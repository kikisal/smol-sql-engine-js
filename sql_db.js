const fs           = require("fs");
const { sqlParse } = require("./query_parser");
const Utility      = require("./sql_utility.js");

const DEBUG_ENABLED = true;

const { SqlTypes, SqlOrdering } = require("./sql_common.js");


// type SQLRow = {[column: string]: any};

function SqlDB(db_name) {
    this.db_name      = db_name;
    this.table_cursor = new Map(); // <string, number>
    this.table_index  = new Map(); // <string, {column: string, index: number[]}[]>
    this.table_schema = new Map(); // <string, SQLSchema>
    this.row_data     = new Map(); // <string, SQLRow[]>
    this.error        = null;
}

SqlDB.createDatabase = function(db_name) {
    return new SqlDB(db_name);
};

SqlDB.prototype = {
    query: function(q) {
        const result = sqlParse(this, q);
        // console.log(result);
    },

    createTable: function(name, schema) {
        if (this.tableExists(name)) 
            throw new Error(`table \`${name}\` already exists`);

        this.table_schema.set(name, schema);
        this.rewindRowCursor(name);
        this._tableDefineIndices(name);
        this.row_data.set(name, []);
    },

    // called once at table initialization
    _tableDefineIndices: function(table_name) {
        if (!this.tableExists(table_name))
            return;

        const schema = this.table_schema.get(table_name);
        let indices = Object.keys(schema).map(key => ({
            column: key, 
            index: []
        }));

        this.table_index.set(table_name, indices);
    },

    rewindRowCursor: function(table_name) {
        if (!this.tableExists(table_name)) 
            return;
        this.table_cursor.set(table_name, 0);
    },

    tableExists: function(name) {
        return this.table_schema.has(name);
    },

    save: function(path, space_count = 0) {
        const transform = (map) => {
            const out = {};
            for (const [key, value] of map) {
                out[key] = value;
            }
            return out;
        };

        const out = {};
        for (const key of Object.keys(db)) {
            if (db[key] instanceof Map) {
                out[key] = transform(db[key]);
            } else {
                out[key] = db[key];
            }
        }

        try { 
            const db_output = JSON.stringify(out, null, space_count);
            fs.writeFileSync(path, db_output);
        } catch(ex) {
            this.log(`SqlDB.save(${path}) Exception caught: `, ex);
        }
    },

    fieldType: function(value) {
        const type = typeof value;
        switch(type) {
            case "number":
                return SqlTypes.NUMBER;
            case "string":
                return SqlTypes.STRING;
            default: return null;
        }
    },

    checkSchema: function(table, row) {
        const schema = this.table_schema.get(table);
        const fields = Object.keys(schema);
        for (const k of fields) {
            if (!(k in row))
                return false;

            if (this.fieldType(row[k]) !== schema[k])
                return false;
        }

        return true;
    },

    addTableRow: function(table, data) {
        if (!this.tableExists(table)) {
            throw new Error(`addTableRow(${table}, data): table ${table} doesn't exist.`);
        }
        if (!this.checkSchema(table, data)) {
            const schema = this.table_schema.get(table);
            throw new Error(`addTableRow(${table}, data): Invalid row data format for table schema: ${JSON.stringify(schema, null, 4)}`);
        };

        const rows = this.row_data.get(table);
        rows.push(data);
    },

    log: function() {
        if (DEBUG_ENABLED) {
            console.log(...arguments);
        } else {
            // TODO: Properly format [Object object] outputs 
            this.error = [...arguments].map(v => v.toString()).join(" ");
        }
    },

    getRow: function(table_name, order_field, order_direction, offset) {
        if (!this.tableExists(table_name)) 
            return null;

        const rows   = this.row_data.get(table_name);
        const cursor = this.table_cursor.get(table_name);
        if (cursor >= rows.length) // do we still have rows to fetch?
            return null;

        const resolveIndex = function(idx) {
            if (order_field) {
                let entries = this.table_index.get(table_name);
                let entry   = null;

                if (!entries) 
                    return idx;

                entry = entries.find((idx_entry) => idx_entry.column == order_field);
                if (!entry) 
                    return idx;

                if (order_direction == SqlOrdering.DESC)
                    idx = (rows.length - 1) - idx;

                return entry.index[idx];
            } else {
                return idx;
            }
        }

        const row = rows[resolveIndex(cursor)];
        this.table_cursor.set(table_name, cursor + 1);
        return row;
    }
};

module.exports = {
    SqlDB,
    SqlTypes,
    SqlOrdering,
    Utility
};