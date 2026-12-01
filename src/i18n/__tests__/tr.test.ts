import { it as italian } from "../it";
import { tr as turkish } from "../tr";

const placeholders = (text: string) => [...text.matchAll(/\{\d+\}/g)].map((match) => match[0]).sort();

// Turkish so far covers the Plan my week texts. Italian has every text the code
// shows (it.test.ts), so a Turkish entry must be one of those.
describe("Turkish", () => {
  it("only has texts the code shows", () => {
    expect(Object.keys(turkish).filter((text) => !(text in italian))).toEqual([]);
  });

  it("keeps each text's values", () => {
    const broken = Object.entries(turkish).filter(
      ([english, translated]) => placeholders(english).join() !== placeholders(translated).join()
    );
    expect(broken).toEqual([]);
  });
});
