Smol subset of SQLite built entirely in JavaScript.
Why would you need it? For when you're too lazy to set-up a whole connection
During the stage of prototyping an app or website.

Example usage:

```js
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

db.save("./db_name.json");

const users  = db.query("SELECT * FROM `users` WHERE `username` = 'name' ORDER BY `id` DESC LIMIT 10;");
```