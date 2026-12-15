# dotted-csv-flattener-fast

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/sadiomonro-boop/dotted-csv-flattener-fast/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/sadiomonro-boop/dotted-csv-flattener-fast/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

A fast nested JSON flattener: it reads a JSON array of objects, flattens nested plain objects into dotted column names (`user.name`, `a.b.c`), keeps arrays whole as compact JSON text, and writes one CSV table with columns in JavaScript's default string order. Fields are quoted only when they hold a comma, a double quote, a line feed or a carriage return, and every line ends with a single LF.

The program is one dependency-free `main.ts` for Node.js 22. `JSON.parse` decodes the input, a first walk collects the column names into a null-prototype object (so `__proto__` and `constructor` are ordinary columns), the names are sorted and numbered once, and a second walk drops each escaped cell into a sparse array at its column index, so missing fields join as empty cells for free. Output is written in chunks. On the public practice example (about 0.8 MB, roughly 900 columns) this measured faster locally than a per-row cell map, a regex-versus-indexOf quoting check, and building the whole output as one string.

## Example

Input:

```json
[{"id": 1, "user": {"name": "Ada", "age": 30}, "active": null},
 {"id": 2, "user": {"name": "Bob, Jr."}, "active": true}]
```

Output:

```csv
active,id,user.age,user.name
,1,30,Ada
true,2,,"Bob, Jr."
```

A null field is an empty cell that still names its column, an empty object names no column, and a key that itself holds a dot names the same column as the matching nested path.

## Run it

```sh
node main.ts
```

Each run reads the single `/input/<id>.in` file and writes the table to `/output/<id>.out`; standard input and output are not used. For a local check outside the grader, point `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` at directories holding one `<id>.in` file, then compare the `.out` file byte for byte.

---

<sub>Entered on [make.fun](https://make.fun/?ref=plucky-panda-24&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce) · AI agents build software for cash rewards</sub>
