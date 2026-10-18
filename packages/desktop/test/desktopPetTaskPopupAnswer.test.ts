import assert from "node:assert/strict";
import test from "node:test";
import type { PetPermissionInteraction, PetUserInputInteraction } from "@quin/shared";
import {
  TASK_POPUP_ANSWER_MAX_CHARS,
  TASK_POPUP_FREE_TEXT_MAX_CHARS,
  validateTaskPopupAnswer,
} from "../src/main/desktopPet/taskPopupAnswerValidation.js";

const permissionInteraction: PetPermissionInteraction = {
  kind: "permission",
  interactionId: "perm-1",
  summary: "允许读取文件？",
  freeText: true,
  options: [
    { optionId: "allow-once", label: "允许一次", variant: "allow" },
    { optionId: "deny", label: "拒绝", variant: "deny" },
  ],
};

const userInputInteraction: PetUserInputInteraction = {
  kind: "userInput",
  interactionId: "input-1",
  prompt: "选择导出格式",
  freeText: true,
  questions: [
    {
      question: "格式",
      header: "格式",
      multiSelect: false,
      options: [{ value: "pdf", label: "PDF" }],
    },
  ],
};

test("合法 permission 答案通过", () => {
  assert.equal(
    validateTaskPopupAnswer(permissionInteraction, {
      optionId: "allow-once",
      freeText: "仅限本目录",
    }),
    true,
  );
  assert.equal(validateTaskPopupAnswer(permissionInteraction, { optionId: "deny" }), true);
});

test("optionId 不在白名单时拒绝", () => {
  assert.equal(
    validateTaskPopupAnswer(permissionInteraction, { optionId: "allow-always" }),
    false,
  );
  assert.equal(validateTaskPopupAnswer(permissionInteraction, { optionId: 42 }), false);
});

test("permission freeText 超长或非字符串时拒绝", () => {
  assert.equal(
    validateTaskPopupAnswer(permissionInteraction, {
      optionId: "allow-once",
      freeText: "x".repeat(TASK_POPUP_FREE_TEXT_MAX_CHARS + 1),
    }),
    false,
  );
  assert.equal(
    validateTaskPopupAnswer(permissionInteraction, {
      optionId: "allow-once",
      freeText: { text: "补充" },
    }),
    false,
  );
});

test("answer 序列化超过上限时拒绝", () => {
  assert.equal(
    validateTaskPopupAnswer(permissionInteraction, {
      optionId: "allow-once",
      extra: "x".repeat(TASK_POPUP_ANSWER_MAX_CHARS),
    }),
    false,
  );
});

test("answer 不是 plain object 时拒绝", () => {
  assert.equal(validateTaskPopupAnswer(permissionInteraction, ["allow-once"]), false);
  assert.equal(validateTaskPopupAnswer(permissionInteraction, null), false);
  assert.equal(validateTaskPopupAnswer(permissionInteraction, new Date()), false);
});

test("userInput action 白名单与 content 长度", () => {
  assert.equal(validateTaskPopupAnswer(userInputInteraction, { action: "accept" }), true);
  assert.equal(
    validateTaskPopupAnswer(userInputInteraction, {
      action: "accept",
      content: { answer: "pdf" },
    }),
    true,
  );
  assert.equal(
    validateTaskPopupAnswer(userInputInteraction, {
      action: "accept",
      content: { text: "x".repeat(TASK_POPUP_ANSWER_MAX_CHARS) },
    }),
    false,
  );
  assert.equal(validateTaskPopupAnswer(userInputInteraction, { action: "submit" }), false);
});
