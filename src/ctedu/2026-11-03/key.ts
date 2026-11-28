
import { group, mathExpr, number, numbers, option, optionBool, rootGroup, tasks4Max2Points, threePoints, twoPoints, word, words, wordsGroup } from "../../utils/quiz-builder";

const form = rootGroup({
  code: 'CTEDU-2026-11-03',
  maxPoints: 25,
  questions: {
    closed: 1,
    opened: 8
  }
}, {
  1: numbers([1, 3, 5, 9, 15, 45]),
  2: number(14, { suffix: 'dní' }),
  3: mathExpr("3x(1-x)", { hintType: 'expression' }, twoPoints),
  4: mathExpr("a=0", { hintType: "equation" }, twoPoints),
  5: group({
    5.1: number(240, { suffix: 'cm^3^' }),
    5.2: number(456, { suffix: 'cm^2^' }, twoPoints),
  }),
  6: group({
    6.1: option("F"),
    6.2: option("E"),
    6.3: option("B"),
  }),
  7: group({
    7.1: number(20, { suffix: '%' }),
    7.2: number(36, { suffix: 'chlapců' }),
    7.3: number(4 / 9, {}, twoPoints),
  }),
  8: group({
    8.1: wordsGroup({
      podmět: "Stolky",
      přísudek: "byly obsazeny"
    }),
    8.2: wordsGroup({
      podmět: "tisícovky",
      přísudek: "se zúčastní"
    })
  }),
  9: group({
    9.1: optionBool(false),
    9.2: optionBool(true),
    9.3: optionBool(true),
    9.4: optionBool(false),
  }, tasks4Max2Points),
  10: words("zedník,ručník,vařečka", threePoints),
  11: word('cvičišti'),

})
export default form;