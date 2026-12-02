# Logger pain

Things that annoyed me while using Nest's built-in `Logger`. If this list gets real problems, that is the reason to add Winston (Stretch 9).

## 1. A crash skips my filter, so it looks and logs differently

`HttpExceptionFilter` has `@Catch(HttpException)`, so it only sees errors that are HTTP exceptions (404, 409, 400, or a 500 thrown on purpose). An unexpected error (a plain `Error`, a database error I did not handle) is not an `HttpException`, so it goes to Nest's own handler instead.

**Result:**

| | Planned 500 | Real crash |
|---|---|---|
| Thrown as | `InternalServerErrorException` | plain `Error` |
| Log line | `ERROR [HttpExceptionFilter] GET /contacts -> 500 test 500` | `ERROR [ExceptionsHandler] Error: test crash` + stack |
| Response to client | my shape (`statusCode`, `message[]`, `path`, `timestamp`) | Nest default: `{"statusCode":500,"message":"Internal server error"}` |

So the same "500" has two log formats and two response shapes. The `error` branch in my filter almost never runs.

**How to test it again** (temporary, remove after). In `contacts.service.ts`, add as the first line of `findAll()`, then call `GET /contacts`:

```ts
throw new InternalServerErrorException('test 500');   // planned 500: goes through my filter
throw new Error('test crash');                        // real crash: skips my filter
```

**Possible fix:** `@Catch()` with no argument catches everything, but then the filter must handle errors that have no `getStatus()`. Not done yet.

## 2. Messages from libraries are raw

Example: sending a body with a trailing comma:

```json
{
    "email": "daniel@example.com",
}
```

logs `WARN [HttpExceptionFilter] PATCH /contacts/1 -> 400 Expected double-quoted property name in JSON at position 37 (line 3 column 1)`.

The text comes from Node's JSON parser and my filter reuses it. "Position 37" is the character index where the parser gave up (the `}`), and the real mistake is just before it (the comma). Accurate, but not friendly, and I cannot shorten it without extra code.

## 3. Failed sends return 201

A failed email is saved with `status: 'failed'` and the response is still `201`. The only place that shows the problem when reading the terminal is the `ERROR [EmailsService]` line. Not a logger fault, but the log is what saves me here. Stretch 5 (background sending) changes this.
