/*
-- Extraction of data by operation --
SELECT:
    fields:           array of fields to collect in the output result
    table_name:       the table from which to retrieve rows data
    condition:        AST of condition to decide if current row must be collected or not.
    order_field:      name of the field to order rows by (used to fetch ordered row index array)
    order_direction?: either ASC or DESC (self-explanatory)
    limit:            number of data in the result set
    offset:           offset to start fetching data from table rows.

Example select syntax:
    SELECT <fields> FROM <table_name> WHERE <condition> ORDER BY <order_field> <order_direction?> LIMIT <limit>[?, <offset>];

<fields> type structure:
    Array of expressions parsed by expr_parser.js

    Note, expressions must be first evaluated
    before evaluating the <condition> AST.

<condition> type structure:
    enum ConditionTypes {
        EqualCond,
        InArrayCond,
        AndConditio,
        OrCondition
    };

    type Condition = {
        type: ConditionTypes,
        value: any
    };

    type FieldType = "string" | "number";

    type EqualCond = {
        field: string,
        value: FieldType
    };

    type InArrayCond = {
        field: string,
        values: FieldType[]
    };

    type AndCondition = {
        c1: Condition,
        c2: Condition
    };

    type OrCondition = {
        c1: Condition,
        c2: Condition
    };

Currently Supported Base Conditions:
    equalCond(field, value);
    inArrayCond(field, values);

Compounded Conditions:
    AND Condition
        c3 = c1 AND c2
    OR Condition
        c3 = c1 OR c2
*/
const { parse_expression, print_tree } = require("./expr_parser.js");
const { ConditionTypes, SqlOperation, SqlOrdering } = require("./sql_common.js");
const { sql_lex, lexer, TokenTypes, tokens_to_stream } = require("./sql_lexer.js");

const ValidOperations = [
    "SELECT",   
    "INSERT",
    "DELETE",
    "DROP"
];

// TODO: Better error handling
function sql_parser_error(msg) {
    throw new Error(msg);
}

const sql_parser = {
    query: null,
    tokens: null
};

function sql_parse_select() {
    const { tokens } = sql_parser;

    const field_exprs = [];
    let   table       = '';
    let all_fields    = false;
    let current       = null; // current read token

    if (tokens.current() && tokens.current().value != '*') {
        while(true) {
            const field_expr = {
                expr: parse_expression(tokens),
                alias: null
            };

            field_exprs.push(field_expr);

            current = tokens.next();

            if (current.type == TokenTypes.KEYWORD && current.value == "AS") {
                field_expr.alias = tokens.get_expected([TokenTypes.IDENTIFIER, TokenTypes.QUOTED_IDENTIFIER]);
                current = tokens.next();
                if (current.type == TokenTypes.PUNCTUATION && current.value == ',')
                    continue;
                
                tokens.put_back();
                break;
            } else {
                if (current.type != TokenTypes.PUNCTUATION) {
                    tokens.put_back();
                    break;
                }

                if (current.type == TokenTypes.PUNCTUATION && current.value != ',') {
                    sql_parser_error('expected token \',\, but got: ', trailing.value);
                }
            }
        }

        tokens.put_back();

        field_exprs.forEach(e => {
            print_tree(e.expr);
        })
    } else {
        all_fields = true;
    }

    // offset it by one
    tokens.next();

    current = tokens.next();
    if (current.type !== TokenTypes.KEYWORD || current.value !== 'FROM')
        sql_parser_error(`expected keyword FROM, found: ${current.value}`);

    table = tokens.get_expected([TokenTypes.IDENTIFIER, TokenTypes.QUOTED_IDENTIFIER]).value;

    console.log("table: ", table);
    console.log("fields", field_exprs);
}

function sql_parse_query(query) {
    const ops = [];
    /*
    fields
    table_name
    condition
    order_field
    order_direction
    limit
    offset
    */
   
    let tokens = sql_lex(query);
    if (!tokens)
        throw new Error(lexer.message);

    sql_parser.tokens = tokens_to_stream(tokens);
    sql_parser.query  = query;

    const operation = sql_parser.tokens.next();
    if (!operation) {
        sql_parser_error(`no valid start operation found in query ${query}`);
    }

    if (operation.type != TokenTypes.KEYWORD || !ValidOperations.includes(operation.value))
        sql_parser_error(`invalid valid starting operation, expected [${ValidOperations.join(", ")}], got ${operation.value} in\n${query}`);

    switch(operation.value) {
        case "SELECT":
            sql_parse_select();
            break;
        case "INSERT":
            throw new Error(`operation ${operation.value} not implemented yet.`);
        case "DELETE":
            throw new Error(`operation ${operation.value} not implemented yet.`);
        case "DROP":
            throw new Error(`operation ${operation.value} not implemented yet.`);
    }

    return ops;
}

function sqlParser(db) {
    this.db           = db;
    this.cond_context = null; // different for each
}

sqlParser.prototype = {
    parse: function(query) {

        // parsed operations from query
        let operations = [
            // ExampleOperation.SELECT[0](5, "Harper Gray")
        ];

        operations = sql_parse_query(query);
        // operation array will be extracted from the result of parsing query, which for now
        // it is omitted for testing the operation executions.
        for (const op of operations) {
            /** if select operation */
            if (op.type == SqlOperation.SELECT) {
                const fields           = op.data.fields || [];   // parsed <fields> AST trees
                const table_name       = op.data.table_name || "";   // parsed <table_name>
                const condition        = op.data.condition || null;   // parsed <condition> AST tree
                const order_field      = op.data.order_field || null;   // parsed <order_field>
                const order_direction  = op.data.order_direction || SqlOrdering.ASC;   // parsed <order_direction>
                const limit            = op.data.limit  || 0;    // parsed <limit> number
                const offset           = op.data.offset || 0;    // parsed <offset> number

                // TODO: Implement grouping.
                this.cond_context = {
                    select_ctx: {
                        row: null,
                        field_table: null
                    },
                    equal_eval: function(cond) {
                        return this.select_ctx.row[cond.field] == cond.value;
                    },
                    in_array_eval: function(cond) {
                        return cond.values.includes(this.select_ctx.row[cond.field]);
                    }
                };

                const resultSet = [];
                // evaluation step
                this.db.rewindRowCursor(table_name);
                let rowCount = 0;
                let row = null;
                do {
                    if (rowCount >= limit) break;

                    row = this.db.getRow(table_name, order_field, order_direction, offset);
                    if (!row) break;

                    const field_table = this.eval_fields_expression(row, fields);
                    // [{name: "id", value: ...}...]


                    // set current parsing row
                    this.cond_context.select_ctx.row         = row;
                    this.cond_context.select_ctx.field_table = field_table;

                    if (this.cond_eval(condition)) {
                        ++rowCount;

                        const result = {};
                        for (const field of fields) {
                            result[field] = row[field];
                        }
                        resultSet.push(result);
                    }
                } while(row !== null);

                op.result = resultSet;
            } else if (op.type == SqlOperation.INSERT) {
                throw new Error(`Operation ${op.type} not implemented.`);
            }
        }

        return operations.map(op => op.result);
    },

    eval_fields_expression: function(row, fields) {
        return null;
    },

    cond_eval: function cond_eval(c) {
        if (!c) return true;

        const condition = c.value;
        switch (c.type) {
            case ConditionTypes.EqualCond: {
                return this.cond_context.equal_eval(condition);
            }
            case ConditionTypes.InArrayCond: {
                return this.cond_context.in_array_eval(condition);
            }
            case ConditionTypes.AndCondition: {
                return this.and_cond_eval(condition.c1, condition.c2);
            }
            case ConditionTypes.OrCondition: {
                return this.or_cond_eval(condition.c1, condition.c2);
            }
            default: return false;
        }
    },

    or_cond_eval: function or_cond_eval(c1, c2) {
        if (!this.cond_eval(c1))
            return this.cond_eval(c2);
        return true;
    },

    and_cond_eval: function and_cond_eval(c1, c2) {
        return this.cond_eval(c1) && this.cond_eval(c2);
    }
};

function sqlParse(db, query) {
    const parser = new sqlParser(db, query);
    return parser.parse(query);
}

module.exports = {
    sqlParse,
    SqlOperation
};