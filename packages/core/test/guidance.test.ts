import test from "node:test";
import assert from "node:assert/strict";
import { guide } from "../src";
test("limits, goals and missing nutrients use different messages", () => {
  assert.match(guide("sodium", 1582, true, {}), /79%.*418 mg below/);
  assert.match(guide("sodium", 1582, false, {}), /Partial/);
  assert.doesNotMatch(guide("sodium", 1582, false, {}), /below/);
  assert.match(guide("sodium", 1582, true, { sodium: 1500 }), /82 mg over/);
  assert.match(guide("sodium", 2000, true, {}), /limit reached/);
  assert.match(guide("fibre", 27, true, {}), /met/);
  assert.match(guide("sugar", 50, true, {}), /free sugar/i);
  assert.match(guide("sodium", null, false, {}), /2000 mg/);
  assert.match(guide("saturatedFat", 5, true, { energy: 1800 }), /20 g/);
});
