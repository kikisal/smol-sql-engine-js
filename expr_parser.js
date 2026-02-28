const { TokenTypes, TokenOperators } = require("./sql_lexer");

/*
This module only parses algebraic-lke expressions,
but it also handles literals and identifiers.

Evaluation module will be used for type checkings between
elements of operation nodes.

BNF rules:
    E := T | E + E | E - E 
    T := F|F*T|F/T
    F := Literal|Identifier|(E)
Where:
    E => Expression
    T => Term
    F => Factor

    Expression can either be a term T, or the addition of two expressions, 
    or the subtraction of two expressions

TODOs:
    - Handle function call syntax.
*/
const IdentifierTokens = [
    TokenTypes.IDENTIFIER,
    TokenTypes.QUOTED_IDENTIFIER
];

const LiteralTokens = [
    TokenTypes.LITERAL_STRING,
    TokenTypes.LITERAL_NUMBER,
    TokenTypes.LITERAL_BOOL
];

const TreeNodeTypes = {
    Literal:    "literal",
    Identifier: "identifier",
    Add:        "add",
    Sub:        "sub",
    Divide:     "divide",
    Multiply:   "multiply"
};

const OpNodeNamesTable = {
    [TreeNodeTypes.Add]:      TokenOperators.Plus,
    [TreeNodeTypes.Sub]:      TokenOperators.Minus,
    [TreeNodeTypes.Multiply]: TokenOperators.Star,
    [TreeNodeTypes.Divide]:   TokenOperators.Divide,
};


function tokens_to_stream(tokens) {
    return {
        buffer: tokens,
        position: 0,
        len: tokens.length,
        
        has_token: function() {
            return this.position < this.len;
        },

        next: function() {
            return this.position >= this.len ? null : this.buffer[this.position++];
        },

        put_back: function() {
            if (this.position > 0)
                --this.position;
        }
    };
}

function tree_node(type, value) {
    if (!(this instanceof tree_node))
        return new tree_node(...arguments);

    this.type  = type;
    this.value = value;
}

function node_type_from(token) {
    if (is_token_identifier(token)) {
        return TreeNodeTypes.Identifier;
    } else if (is_token_literal(token)) {
        return TreeNodeTypes.Literal;
    } else { 
        switch(token.value) {
            case TokenOperators.Plus:
                return TreeNodeTypes.Add;
            case TokenOperators.Minus:
                return TreeNodeTypes.Sub;
            case TokenOperators.Star:
                return TreeNodeTypes.Multiply;
            case TokenOperators.Divide:
                return TreeNodeTypes.Divide;
        }
    }
}

function is_token_literal(tok) {
    return LiteralTokens.includes(tok.type);
}

function is_token_identifier(tok) {
    return IdentifierTokens.includes(tok.type);
}

/*
type tree_node {
    type: "literal" | "identifier" | "add" | "sub" | "divide" | "multiply"
    value: any;
};
*/

function tree_to_string_expr(tree) {
    switch(tree.type) {
        case TreeNodeTypes.Literal:
        case TreeNodeTypes.Identifier:
            return tree.value.token.value;
        case TreeNodeTypes.Add:
            return `(${tree_to_string_expr(tree.value.a)} + ${tree_to_string_expr(tree.value.b)})`;
        case TreeNodeTypes.Sub:
            return `(${tree_to_string_expr(tree.value.a)} - ${tree_to_string_expr(tree.value.b)})`;
        case TreeNodeTypes.Divide:
            return `(${tree_to_string_expr(tree.value.a)} / ${tree_to_string_expr(tree.value.b)})`;
        case TreeNodeTypes.Multiply:
            return `(${tree_to_string_expr(tree.value.a)} * ${tree_to_string_expr(tree.value.b)})`;
    }
}

function print_tree(tree) {
    console.log(tree_to_string_expr(tree));
}

function print_tree_nodes(tree, depth = 1) {
    let value = "";
    if (tree.type == TreeNodeTypes.Identifier || tree.type == TreeNodeTypes.Literal) {
        value = tree.value.token.value;
    } else {
        value = OpNodeNamesTable[tree.type];
    }

    console.log(`${"\t".repeat(depth - 1)}node(${tree.type}, ${value})`);
    if (tree.type == TreeNodeTypes.Add || tree.type == TreeNodeTypes.Sub || tree.type == TreeNodeTypes.Multiply) {
        print_tree_nodes(tree.value.a, depth + 1);
        print_tree_nodes(tree.value.b, depth + 1);
    }
}

function parse_expression(tokens) {
    let a = parse_term(tokens);
    
    while (true) {
        const token = tokens.next();
        
        if (token && (token.value == "+" || token.value == "-")) {
            const b = parse_term(tokens);
            a = tree_node(node_type_from(token), {a, b});
        } else {
            tokens.put_back();
            return a;
        }
    }
}

function parse_factor(tokens) {
    const token = tokens.next();
    if (token.value == "(") {
        const expr = parse_expression(tokens);
        const p = tokens.next();
        if (!p || p.value !== ')')
            parser_error("invalid syntax missing ')'", tokens);

        return expr;
    }

    if (is_token_literal(token) || is_token_identifier(token)) {
        return tree_node(node_type_from(token), {token: token});
    } else 
        parser_error("expected literal or identifier", tokens);

    return null;
}

function parse_term(tokens) {
    let factor = parse_factor(tokens);
    const op   = tokens.next();
    if (!op) return factor;

    if (op.value == "*" || op.value == "/") {
        return tree_node(node_type_from(op), {a: factor, b: parse_term(tokens)});
    } else {
        tokens.put_back();
        return factor;
    }
}

function parser_error(msg, tokens) {
    tokens.put_back();
    const token = tokens.next();
    tokens.put_back();

    throw new Error(`SQL Parser error: ${msg} near ${token && token.value}`);
}

module.exports = {
    parse_expression,
    print_tree,
    print_tree_nodes
};