# Day 3 Reflection – Test Doubles & Outside-in TDD

## What I learned

### Test doubles
- **Stub:** when we call it, it returns a specific, fixed answer. In my project, the error page test uses a stub: `vi.fn().mockResolvedValue('<html>500 Internal Server Error</html>')`.
- **Mock:** it verifies the **calls**, not the result: whether a function was called, with which arguments, and how many times. My "calls the payer once with the member ID" test uses a mock with `toHaveBeenCalledWith('M123')` and `toHaveBeenCalledTimes(1)`.
- **Spy:** this was new for me. It wraps a real function and lets me check whether it was called. My "does not call the payer for an invalid ID" test uses `vi.spyOn(payer, 'isCovered')`.
- **Fake:** my own simple working implementation that stores data. `FakePayerClient` keeps an in-memory list of covered members, and `SlowPayerClient` answers after a delay.

### Outside-in TDD
This was also new for me. We start from the outside and move inward. As a caller, I only need to know whether a member is eligible for a given member ID. Writing that test first showed me that the service needs a **payer client** that tells whether the member is covered or not covered. So I defined only the `PayerClient` interface and used a fake for it, and I never had to build the real network client.

### Vitest tools
- `vi.fn()` with `mockResolvedValue` to create stubs and mocks
- `vi.spyOn()` to watch a real method
- `toHaveBeenCalledWith` / `toHaveBeenCalledTimes` / `not.toHaveBeenCalled` to check calls
- `vi.useFakeTimers()` and `vi.advanceTimersByTimeAsync()` to test a slow payer without really waiting
- `await expect(...).rejects.toThrow(...)` to test async errors

## Where did a mock make a test brittle?
The "calls the payer once with the member ID" test checks **how** the service talks to the payer, not **what** it returns. If I later add a cache, retry the call once, or rename `isCovered`, this test will break even though the answer is still correct. The spy test, "does not call the payer for an invalid ID", has the same problem: it is tied to the inside of the service.

When I broke the code on purpose (calling the payer with `memberId + 'X'`), both the fake test and the mock test caught it. The fake test reported a wrong **result**, and the mock test reported a wrong **call**. The difference only shows during a refactor that changes how the service works but not what it returns: then the mock test breaks and the fake test keeps passing.

## Where did a fake make a test clearer?
`new FakePayerClient(['M123'])` with `check('M124', payer)` reads like a real situation: only M123 is covered, so M124 is not covered. `new SlowPayerClient(10_000)` says exactly what is being tested: a payer that takes 10 seconds. These tests only check the result, so they are easy to read and they survive refactoring.

## Takeaway
I would use **fakes** by default, because they test behaviour and stay stable. I would use **mocks and spies** only when the call itself matters, for example to make sure we do not send an invalid ID over the network.
