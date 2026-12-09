import { expect, it } from "vitest";
import { corpusRootUrl, toBuckwalter } from "./buckwalter";

it("transliterates roots to Buckwalter", () => {
  expect(toBuckwalter("صبر")).toBe("Sbr");
  expect(toBuckwalter("أله")).toBe(">lh");
  expect(toBuckwalter("قول")).toBe("qwl");
  expect(corpusRootUrl("صبر")).toBe("https://corpus.quran.com/qurandictionary.jsp?q=Sbr");
});
