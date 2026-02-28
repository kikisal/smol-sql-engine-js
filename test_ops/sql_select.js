/*
This is just a bunch of predefiend sql operation objects for testing purposes. It is not needed for the actual library use
*/

const { ConditionTypes, SqlOperation } = require("./../sql_common.js");

const ExampleOperation = {
    SELECT: [
        // SELECT `id`, `name` FROM `users` WHERE `id` = 5 OR `name` = 'Harper Gray';
        (id, name) => ({
            type: SqlOperation.SELECT,
            data: {
                fields: ['id', 'name'],
                table_name: 'users',
                condition: {
                    type: ConditionTypes.OrCondition,
                    value: {
                        c1: {
                            type: ConditionTypes.EqualCond,
                            value: {
                                field: "id",
                                value: id
                            }
                        },
                        c2: {
                            type: ConditionTypes.EqualCond,
                            value: {
                                field: "name",
                                value: name
                            }
                        }
                    }
                },
                order_field: null,
                order_direction: SqlOperation.ASC,
                limit:  3,
                offset: 0,
            },
            result: null
        })
    ]
}

module.exports = {
    ExampleOperation
};