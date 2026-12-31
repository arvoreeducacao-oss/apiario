import { isRecordRequest } from "./recordButton";

it("hears only the record request", () => {
  expect(isRecordRequest('{"type":"record"}')).toBe(true);
  for (const message of ["", "null", "[]", "{}", '"record"', '{"type":"page"}']) {
    expect(isRecordRequest(message)).toBe(false);
  }
});
