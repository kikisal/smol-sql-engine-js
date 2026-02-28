const ConditionTypes = {
    EqualCond:    "EqualCond",
    InArrayCond:  "InArrayCond",
    AndCondition: "AndCondition",
    OrCondition:  "OrCondition"
};

const SqlOperation = {
    SELECT: "select",
    INSERT: "insert",
    DELETE: "delete"
};

const SqlTypes = {
    NUMBER: "number",
    STRING: "string"
};

const SqlOrdering = {
    ASC:    "asc",
    DESC:   "desc"
};

module.exports = {
    ConditionTypes,
    SqlOperation,
    SqlTypes,
    SqlOrdering,
};