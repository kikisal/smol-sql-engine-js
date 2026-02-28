/*
Token Types:
    - KEYWORDS    (SELECT, INSERT, DELETE, FROM, WHERE, ORDER, BY, ASC, DESC)
    - IDENTIFIERS (users, order_id, `some_table`)
    - LITERALS    ('hello', 123.3920, TRUE, FALSE)
    - OPERATORS   (*, =, >=, <>, +, -, <=, >, <, !=)
    - PUNCTUATION (',', '(', ')', ';', '.')
*/

const TokenTypes = {
    KEYWORD:           'keyword',
    IDENTIFIER:        'identifier',
    QUOTED_IDENTIFIER: 'quoted_identifier',
    LITERAL_STRING:    'literal_string',
    LITERAL_NUMBER:    'literal_number',
    LITERAL_BOOL:      'literal_bool',
    OPERATOR:          'operator',
    BOOL_OPERATOR:     'bool_operator',
    PUNCTUATION:       'punctuation',
};

const TOKEN_KEYWORDS = [
    "SELECT",
    "INSERT",
    "DELETE",
    "FROM",
    "WHERE",
    "ORDER",
    "BY",
    "ASC",
    "DESC",
    "AS",
    "LIMIT",
    "INTO",
    "VALUES",
    "TABLE",
    "DROP",
    "TRUNCATE"
];

const TOKEN_BOOL_OPERATORS = [
    "AND",
    "OR",
    "&&",
    "||"
];

const TOKEN_BOOL_LITERALS = [
    "TRUE",
    "FALSE"
];

const TOKEN_PUNCTUATIONS = [
    ',', 
    '(', 
    ')', 
    ';',
    '.'
];

const TokenOperators = {
    Star:               '*',
    Divide:             '/',
    Equal:              '=',
    GreaterThanEqualTo: '>=',
    Angular:            '<>',
    Plus:               '+',
    Minus:              '-',
    LessThanEqualTo:    '<=',
    LessThan:           '>',
    GreaterThan:        '<',
    NotEqual:           '!=',
    Not:                'NOT',
    Hat:                '^'
};

const TOKEN_OPERATORS = [
    TokenOperators.Star, 
    TokenOperators.Divide,
    TokenOperators.Equal, 
    TokenOperators.GreaterThanEqualTo, 
    TokenOperators.Angular, 
    TokenOperators.Plus,
    TokenOperators.Minus,
    TokenOperators.LessThanEqualTo,
    TokenOperators.LessThan,
    TokenOperators.GreaterThan,
    TokenOperators.NotEqual,
    TokenOperators.Not,
    TokenOperators.Hat,
];

const LexerStates = {
    LEXER_READ_TOKEN: 'lexer_read_token',
    LEXER_IDENTIFY_TOKEN: 'lexer_identify_token',
    LEXER_LITERAL_NUMBER: 'lexer_literal_number',
    LEXER_OPERATOR: 'lexer_operator',
    LEXER_LITERAL_STRING: 'lexer_literal_string',
    LEXER_QUOTED_IDENTIFIER: 'lexer_quoted_identifier',
    LEXER_IDENTIFIER_KEYWORD: 'lexer_identifier_keyword',
    LEXER_COMFIRM_KEYWORD: 'lexer_comfirm_keyword',
};

// revertable states are states
// that do not handle the lexer stop
const revertable_states = [
    LexerStates.LEXER_QUOTED_IDENTIFIER,
    LexerStates.LEXER_LITERAL_STRING,
    LexerStates.LEXER_READ_TOKEN,
];

const EOB = -1;

const lexer = {
    state:   null,
    message: null,
    keyword: null,
    escape:  false,
    literal_string_close_quote: 0,
    operator_string: null,
    digit:   null,
    op_type: null,
    stream:  null,
    tokens:  null,
};

// dont take these types too seriously, this is just conceptual
// type TokenLiteral = {
//     type: string,
//     value: any
// };

// type Token = {
//     type: TokenTypes
//     value: string | TokenLiteral,
// };

const is_whitespace    = (c) => c == ' ' || c == '\n';
const is_keyword       = (str) => TOKEN_KEYWORDS.includes(str.toUpperCase());
const is_bool_literal  = (str) => TOKEN_BOOL_LITERALS.includes(str.toUpperCase());
const is_bool_operator = (str, fully) => !fully ? (TOKEN_BOOL_OPERATORS.includes(str.toUpperCase()) || TOKEN_BOOL_OPERATORS.map(op => op[0]).includes(str)) : TOKEN_BOOL_OPERATORS.includes(str.toUpperCase());
const is_operator      = (str, fully) => !fully ? (TOKEN_OPERATORS.includes(str) || TOKEN_OPERATORS.map(op => op[0]).includes(str)) : TOKEN_OPERATORS.includes(str);
const is_punctuation   = (str) => TOKEN_PUNCTUATIONS.includes(str);

function tokens_to_stream(tokens) {
    return {
        buffer: tokens,
        position: 0,
        len: tokens.length,
        
        has_token: function() {
            return this.position < this.len;
        },

        current: function() {
            return this.buffer[this.position];
        },

        next: function() {
            return this.position >= this.len ? null : this.buffer[this.position++];
        },

        get_expected: function(tokens) {
            const t = this.next();
            if (!tokens.includes(t.type)) 
                throw new Error(`expected [${tokens.join(", ")}], got ${t.type}`);
            return t;
        },

        put_back: function() {
            if (this.position > 0)
                --this.position;
        }
    };
}

function Token(type, value, position) {
    if (!(this instanceof Token)) {
        return new Token(type, value, position);
    }

    this.type     = type;
    this.value    = value;
    this.position = position;
}

function string_to_stream(str) {
    const stream = {
        buffer: str,
        position: 0,
        len: str.length,
        line: 1,
        column: 1,

        has_char: function() {
            return this.position < this.len;
        },
        update_line_col: function(c, increment) {
            if (increment) {
                if (c == '\n') {
                    this.line++;
                    this.column = 1;
                } else {
                    this.column++;
                }
            } else {
                if (--this.column == 1) {
                    if (this.line > 1) --this.line;
                }
            }
        },

        get_char: function() {
            const c = this.position >= this.len ? EOB : this.buffer[this.position++];
            this.update_line_col(c, true);
            return c;
        },
        move_back: function() {
            --this.position;
            this.update_line_col(0, false);
        }
    };

    return stream;
}

function lexer_error(lexer, message, cursor_offset = 0) {
    lexer.stream.move_back();

    lexer.message = message;
    lexer.state   = 'lexer_stop';

    lexer.message = `${lexer.message} in ${lexer.stream.line}:${lexer.stream.column - 1}\n`;
    const parts = lexer.stream.buffer.split("\n");
    lexer.message += parts[lexer.stream.line - 1] + "\n";
    lexer.message += " ".repeat(lexer.stream.column - 2 + cursor_offset) + '^';
}

function lexer_reset(lexer) {
    lexer.state     = LexerStates.LEXER_READ_TOKEN;
    lexer.message   = null;
    lexer.keyword   = '';
    lexer.escape    =  false;
    lexer.literal_string_close_quote = 0;
    lexer.operator_string = '';
    lexer.digit     =  '';
    lexer.op_type   =  null;
}

// returns array of tokens
function sql_lex(query_string) {
    const tokens = []; // output of the lexer.
    const stream = string_to_stream(query_string);
    
    lexer_reset(lexer);

    lexer.stream = stream;
    lexer.tokens = tokens;

    while (lexer.state != 'lexer_stop') {
        let c = stream.get_char();
        
        if (c == EOB && revertable_states.includes(lexer.state)) {
            lexer.state = 'lexer_stop';
            break;
        }
        
        switch(lexer.state) {
            case LexerStates.LEXER_READ_TOKEN:
                if (is_whitespace(c))
                    continue;
                lexer.state = LexerStates.LEXER_IDENTIFY_TOKEN;
                stream.move_back();
                break;
            case LexerStates.LEXER_IDENTIFY_TOKEN: {
                if (isLetter(c)) {
                    lexer.state = LexerStates.LEXER_IDENTIFIER_KEYWORD;
                    lexer.keyword = '';
                    stream.move_back();
                } else if (c == '`') {
                    lexer.state = LexerStates.LEXER_QUOTED_IDENTIFIER;
                    lexer.keyword = '';
                } else if (c == "'" || c == '"') {
                    lexer.state   = LexerStates.LEXER_LITERAL_STRING;
                    lexer.keyword = '';
                    lexer.escape  = false;
                    lexer.literal_string_close_quote = c;
                } else if (is_punctuation(c)) {
                    tokens.push(Token(
                        TokenTypes.PUNCTUATION,
                        c,
                        stream.position - 1
                    ));

                    lexer.state = LexerStates.LEXER_READ_TOKEN;
                } else if (is_operator(c)) {
                    lexer.state   = LexerStates.LEXER_OPERATOR;
                    lexer.op_type = TokenTypes.OPERATOR;
                    stream.move_back();
                } else if (is_bool_operator(c)) {
                    lexer.state   = LexerStates.LEXER_OPERATOR;
                    lexer.op_type = TokenTypes.BOOL_OPERATOR;
                    stream.move_back();
                } else if (isDigit(c)) {
                    lexer.state = LexerStates.LEXER_LITERAL_NUMBER;
                    lexer.digit = '';
                    stream.move_back();
                } else {
                    lexer_error(lexer, `unrecognized char ${c}`, 1);
                }
                break;
            }
            case LexerStates.LEXER_LITERAL_NUMBER: {
                if (c == EOB || !isDigit(c) && c !== '.') {
                    lexer.state = LexerStates.LEXER_READ_TOKEN;
                    const parts = lexer.digit.split(".");
                    let num = parts[0];
                    if (parts[1])
                        num += '.' + parts[1].split(".").reduce((a, b) => a+b);
                    
                    tokens.push(Token(
                        TokenTypes.LITERAL_NUMBER,
                        parseFloat(num),
                        stream.position - lexer.digit.length
                    ));
                    
                    if (c !== EOB)
                        stream.move_back();
                } else {
                    lexer.digit += c;
                }
                break;
            }
            case LexerStates.LEXER_OPERATOR: {
                if (lexer.operator_string.length < 1) {
                    lexer.operator_string += c;
                    break;
                } 

                const is_op_fn = lexer.op_type == TokenTypes.BOOL_OPERATOR ? is_bool_operator : is_operator;

                if (c == EOB || !is_op_fn(lexer.operator_string + c)) {
                    if (!is_op_fn(lexer.operator_string, true))
                    {
                        lexer_error(lexer, `unrecognized ${lexer.op_type == TokenTypes.BOOL_OPERATOR ? "boolean " : ""}operator '${lexer.operator_string}'`);
                        break;
                    }
                    lexer.state = LexerStates.LEXER_READ_TOKEN;

                    tokens.push(Token(
                        lexer.op_type,
                        lexer.operator_string,
                        stream.position - lexer.operator_string.length
                    ));
                    
                    lexer.operator_string = '';

                    if (c != EOB) {
                        stream.move_back();
                    }
                } else {
                    lexer.operator_string += c;
                }
                        
                break;
            }
            case LexerStates.LEXER_LITERAL_STRING: {

                if (c == '\\' && !lexer.escape) {
                    lexer.escape = true;
                    break;
                }

                if (c == lexer.literal_string_close_quote && !lexer.escape) {
                    tokens.push(Token(
                        TokenTypes.LITERAL_STRING,
                        lexer.keyword,
                        stream.position - lexer.keyword.length
                    ));

                    lexer.state = LexerStates.LEXER_READ_TOKEN;
                } else {
                    lexer.keyword += c;
                    if (lexer.escape) 
                        lexer.escape = false;
                }

                break;
            }
            case LexerStates.LEXER_QUOTED_IDENTIFIER: {
                if (c == '`') {
                    tokens.push(Token(
                        TokenTypes.QUOTED_IDENTIFIER,
                        lexer.keyword,
                        stream.position - lexer.keyword.length
                    ));

                    lexer.state = LexerStates.LEXER_READ_TOKEN;
                } else {
                    lexer.keyword += c;
                }
                break;
            }
            case LexerStates.LEXER_IDENTIFIER_KEYWORD: {
                if (is_whitespace(c) || !(isLetter(c) || isDigit(c))) {
                    stream.move_back();
                    lexer.state = LexerStates.LEXER_COMFIRM_KEYWORD;
                } else {
                    lexer.keyword += c;
                }
                break;
            }
            case LexerStates.LEXER_COMFIRM_KEYWORD: {
                let pos = (stream.position + 1) - lexer.keyword.length;
                // + 1 because we moved back the position cursor before
                // updating the state to LexerStates.LEXER_COMFIRM_KEYWORD

                let token = null;
                                
                if (is_keyword(lexer.keyword)) {
                    token = Token(
                        TokenTypes.KEYWORD,
                        lexer.keyword.toUpperCase(),
                        pos
                    );
                } else if (is_operator(lexer.keyword.toUpperCase())) {
                    token = Token(
                        TokenTypes.OPERATOR,
                        lexer.keyword.toUpperCase(),
                        pos
                    );
                } else if (is_bool_literal(lexer.keyword)) {
                    token = Token(
                        TokenTypes.LITERAL_BOOL,
                        lexer.keyword.toUpperCase(),
                        pos
                    );
                } else if (is_bool_operator(lexer.keyword)) {
                    token = Token(
                        TokenTypes.BOOL_OPERATOR,
                        lexer.keyword.toUpperCase(),
                        pos
                    );
                } else {
                    token = Token(
                        TokenTypes.IDENTIFIER,
                        lexer.keyword,
                        pos
                    );
                }

                tokens.push(token);
                lexer.state = "lexer_read_token";
                stream.move_back();
                break;
            }
        }
    
        if (lexer.state == 'lexer_stop')
            break;
    }

    if (lexer.message)
        return null;

    return tokens;
}

function isLetter(str) {
    return str.length === 1 && str.match(/[a-z]/i);
}

function isDigit(str) {
    return str.length === 1 && str.match(/[0-9]/i);
}

module.exports = {
    sql_lex,
    lexer,
    TokenTypes,
    TokenOperators,
    tokens_to_stream
};