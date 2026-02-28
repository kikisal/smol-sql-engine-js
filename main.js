const { SqlDB, SqlTypes, Utility } = require("./sql_db.js");

const db = SqlDB.createDatabase("db_name");

db.createTable("users", {
    "id":       SqlTypes.NUMBER,
    "name":     SqlTypes.STRING,
    "email":    SqlTypes.STRING,
    "password": SqlTypes.STRING
});

for (let i = 0; i < 10; ++i) {
    db.addTableRow("users", {
        id: i,
        name:     Utility.randomName(),
        email:    Utility.randomEmail(),
        password: Utility.randomPassword(),
    });
}

/*
node(add, +)
        node(add, +)
                node(identifier, username)
                node(literal, _)
        node(identifier, last_name)
*/
const users  = db.query("SELECT * FROM `users` WHERE `username` = '' ORDER BY `id` DESC LIMIT 10;");