import { brainDumpRequestSchema } from "@server/brainDump/brainDumpRequest";
import { BRAIN_DUMP_MAX_TEXT_LENGTH } from "../limits";

const REQUEST = { timeZone: "Europe/Rome" };

describe("Brain Dump text length boundary", () => {
  it("accepts 1999 and 2000 characters and rejects 2001", () => {
    expect(BRAIN_DUMP_MAX_TEXT_LENGTH).toBe(2000);

    expect(brainDumpRequestSchema.safeParse({ ...REQUEST, text: "a".repeat(1999) }).success).toBe(true);
    expect(brainDumpRequestSchema.safeParse({ ...REQUEST, text: "a".repeat(BRAIN_DUMP_MAX_TEXT_LENGTH) }).success).toBe(
      true
    );
    expect(
      brainDumpRequestSchema.safeParse({ ...REQUEST, text: "a".repeat(BRAIN_DUMP_MAX_TEXT_LENGTH + 1) }).success
    ).toBe(false);
  });
});
