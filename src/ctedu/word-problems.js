// src/components/math.ts
var defaultHelpers = {
  convertToFraction: (d) => d,
  convertToFractionAsLatex: (d) => d,
  convertToUnit: (d) => d,
  unitAnchor: () => 1,
  solveLinearEquation: (fist, second, variable) => NaN,
  solveQuadraticEquation: (fist, second, variable) => [],
  evalExpression: (expression, context) => NaN,
  evalNodeToNumber: (expression) => NaN,
  substituteContext: (expression, context) => NaN
};
var helpers = defaultHelpers;
function configure(config) {
  helpers = { ...defaultHelpers, ...config };
}
var EmptyUnit = "";
function dimensionEntity(unit = "cm") {
  return {
    length: { entity: "d\xE9lka", unit },
    area: { entity: "obsah", unit: unit === EmptyUnit ? EmptyUnit : `${unit}2` },
    volume: { entity: "objem", unit: unit === EmptyUnit ? EmptyUnit : `${unit}3` },
    lengths: ["d\xE9lka", unit],
    areas: ["obsah", unit === EmptyUnit ? EmptyUnit : `${unit}2`],
    volumes: ["objem", unit === EmptyUnit ? EmptyUnit : `${unit}3`]
  };
}
var dim = dimensionEntity();
function angleEntity(unit = "deg") {
  return {
    angle: { entity: "\xFAhel", unit },
    angles: ["\xFAhel", unit]
  };
}
function isQuantityPredicate(value) {
  return ["cont", "comp", "transfer", "rate", "comp-diff", "transfer", "rate-quota", "quota", "delta"].includes(value.kind);
}
function isRatioPredicate(value) {
  return ["ratio", "comp-ratio"].includes(value.kind);
}
function isRatiosPredicate(value) {
  return ["ratios"].includes(value.kind);
}
function isRatePredicate(value) {
  return value.kind === "rate";
}
function isQuotaPredicate(value) {
  return value.kind === "quota";
}
function ctor(kind) {
  return { kind };
}
function ctorUnit(unit, entity) {
  return { kind: "unit", unit, entity };
}
function sum(wholeAgent, wholeEntity) {
  return { kind: "sum", wholeAgent, wholeEntity };
}
function ctorRate(agent, baseQuantity = 1) {
  return { kind: "rate", agent: normalizeToAgent(agent), baseQuantity };
}
function ctorRestQuantity(agent) {
  return { kind: "rest-quantity", agent: normalizeToAgent(agent) };
}
function ctorQuotaQuantity(agent) {
  return { kind: "quota-quantity", agent: normalizeToAgent(agent) };
}
function ctorQuota(agent, entity, moduloType) {
  return { kind: "quota", agent: normalizeToAgent(agent), entity, moduloType };
}
function counter(agent, quantity, { asRatio } = {}) {
  return { kind: "cont", agent: normalizeToAgent(agent), quantity, entity: "", asRatio };
}
function double() {
  return counter("dvojn\xE1sobek", 2);
}
function doubleProduct(agent) {
  return [double(), product(agent)];
}
function half() {
  return counter("polovina", 1 / 2, { asRatio: true });
}
function quater() {
  return counter("\u010Dtvrtina", 1 / 4, { asRatio: true });
}
function third() {
  return counter("t\u0159etina", 1 / 3, { asRatio: true });
}
function halfProduct(agent) {
  return [half(), product(agent)];
}
function quaterProduct(agent) {
  return [quater(), product(agent)];
}
function thirdProduct(agent) {
  return [third(), product(agent)];
}
function product(wholeAgent, partAgents, asEntity) {
  return {
    kind: "product",
    wholeAgent,
    ...asEntity != null && { wholeEntity: toEntity(asEntity) },
    partAgents: partAgents ?? []
  };
}
function ctorRound(order = 1) {
  return { kind: "round", order };
}
function ctorLinearEquation(agent, entity, variable = "x") {
  return { kind: "linear-equation", agent, variable, entity };
}
function ctorPercent() {
  return { kind: "ratio", asPercent: true };
}
function ctorComparePercent() {
  return { kind: "comp-ratio", asPercent: true };
}
function ctorRatios(agent, { useBase } = {}) {
  return { kind: "ratios", whole: agent, useBase };
}
function ctorRatio(agent) {
  return { kind: "ratio", whole: agent };
}
function ctorComplement(part) {
  return { kind: "complement", part };
}
function ctorDifference(differenceAgent) {
  return { kind: "diff", differenceAgent };
}
function ctorSlide(agent) {
  return { kind: "slide", agent };
}
function cont(agent, quantity, entity, unit, opts) {
  return { kind: "cont", agent: normalizeToAgent(agent), quantity, entity, unit, asRatio: opts?.asFraction };
}
function evalExprAsCont(expression, agent, entity, opts = {}) {
  return { kind: "eval-expr", expression, predicate: { kind: "cont", agent: normalizeToAgent(agent), ...entity, asRatio: opts.asRatio } };
}
function evalFormulaAsCont(f, expression, agent, entity, opts = {}) {
  return { kind: "eval-formula", expression: expression(f.formula), formulaName: f.name, predicate: { kind: "cont", agent: normalizeToAgent(agent), ...entity, asRatio: opts.asRatio } };
}
function ctorOption(optionValue, expectedValue, expectedValueOptions = { asPercent: false, asFraction: false }) {
  return {
    kind: "eval-option",
    expression: convertToExpression(expectedValue, "closeTo", expectedValueOptions),
    expressionNice: convertToNiceExpression(expectedValue, "equal", { ...expectedValueOptions, asPercent: false }),
    expectedValue,
    expectedValueOptions,
    optionValue,
    compareTo: "closeTo"
  };
}
function ctorExpressionOption(optionValue, expression) {
  return { kind: "eval-option", expression, expressionNice: expression, optionValue };
}
function ctorBooleanOption(expectedValue, compareTo = "closeTo", expectedValueOptions = { asPercent: false, asFraction: false }) {
  return {
    kind: "eval-option",
    expression: convertToExpression(expectedValue, compareTo, expectedValueOptions),
    expressionNice: convertToNiceExpression(expectedValue, compareTo == "closeTo" ? "equal" : compareTo, { ...expectedValueOptions, asPercent: false }),
    expectedValue,
    expectedValueOptions,
    compareTo
  };
}
function convertToNiceExpression(expectedValue, compareTo, expectedValueOptions) {
  return convertToExpression(expectedValue, compareTo, expectedValueOptions, expectedValueOptions.expectedValueLabel ?? "zji\u0161t\u011Bn\xE1 hodnota");
}
function convertToExpression(expectedValue, compareTo, expectedValueOptions, variable = "x") {
  const convertedValue = Array.isArray(expectedValue) ? expectedValue : expectedValueOptions.asFraction ? helpers.convertToFraction(expectedValue) : expectedValueOptions.asPercent ? expectedValue / 100 : expectedValue;
  const toCompare = (comp2) => `${variable} ${comp2} ${convertedValue}`;
  switch (compareTo) {
    case "equal":
      return toCompare("==");
    case "greater":
      return toCompare(">");
    case "greaterOrEqual":
      return toCompare("=>");
    case "smaller":
      return toCompare("<");
    case "smallerOrEqual":
      return toCompare("=<");
    default:
      return `closeTo(${variable}, ${convertedValue})`;
  }
}
function comp(agentA, agentB, quantity, entity) {
  return { kind: "comp", agentA, agentB, quantity, entity: toEntity(entity).entity, unit: toEntity(entity).unit };
}
function compAngle(agentA, agentB, relationship) {
  return { kind: "comp-angle", agentA, agentB, relationship };
}
function pythagoras(longestSite, sites) {
  return { kind: "pythagoras", longest: longestSite, sites };
}
function triangleAngle(agent) {
  return { kind: "triangle-angle", agent };
}
function compRelative(agentA, agentB, ratio2, asPercent) {
  if (ratio2 <= -1 && ratio2 >= 1) {
    throw "Relative compare should be between (-1,1).";
  }
  return { kind: "comp-ratio", agentA, agentB, ratio: 1 + ratio2, asPercent };
}
function compRelativePercent(agentA, agentB, percent2) {
  return compRelative(agentA, agentB, percent2 / 100, true);
}
function compRatio(agentA, agentB, ratio2) {
  return { kind: "comp-ratio", agentA, agentB, ratio: ratio2 };
}
function ratio(whole, part, ratio2) {
  return { kind: "ratio", whole, part, ratio: ratio2 };
}
function percent(whole, part, percent2) {
  return { kind: "ratio", whole, part, ratio: percent2 / 100, asPercent: true };
}
function ratios(whole, parts, ratios2) {
  return { kind: "ratios", parts, whole, ratios: ratios2 };
}
function contAngle(agent, quantity, unit = "deg") {
  return cont(agent, quantity, angleEntity().angle.entity, unit);
}
var rightAngleAgent = "prav\xFD \xFAhel";
function contRightAngle(agent) {
  return contAngle(agent ?? rightAngleAgent, 90, "deg");
}
var triangleAngleSumAgent = "sou\u010Det \xFAhl\u016F v troj\xFAheln\xEDku";
function contTringleAngleSum(agent) {
  return contAngle(agent ?? triangleAngleSumAgent, 180, "deg");
}
function contLength(agent, quantity, unit = "cm") {
  return cont(agent, quantity, dimensionEntity().length.entity, unit);
}
function contArea(agent, quantity, unit = "cm2") {
  return cont(agent, quantity, dimensionEntity().area.entity, unit);
}
function contVolume(agent, quantity, unit = "cm3") {
  return cont(agent, quantity, dimensionEntity().volume.entity, unit);
}
function squareArea(wholeAgent, unit = "cm2") {
  return evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.S, wholeAgent, { entity: dim.area.entity, unit });
}
function triangleArea(wholeAgent, unit = "cm2") {
  return evalFormulaAsCont(formulaRegistry.surfaceArea.triangle, (x) => x.S, wholeAgent, { entity: dim.area.entity, unit });
}
function circleArea(wholeAgent, unit = "cm2") {
  return evalFormulaAsCont(formulaRegistry.surfaceArea.circle, (x) => x.S, wholeAgent, { entity: dim.area.entity, unit });
}
function cuboidVolume(wholeAgent, unit = "cm3") {
  return evalFormulaAsCont(formulaRegistry.volume.cuboid, (x) => x.V, wholeAgent, { entity: dim.volume.entity, unit });
}
function baseAreaVolume(wholeAgent, unit = "cm3") {
  return evalFormulaAsCont(formulaRegistry.volume.baseArea, (x) => x.V, wholeAgent, { entity: dim.volume.entity, unit });
}
function productCombine(wholeAgent, wholeEntity, partAgents) {
  return {
    kind: "product-combine",
    wholeAgent,
    partAgents: partAgents ?? [],
    wholeEntity: toEntity(wholeEntity)
  };
}
function gcd(agent, entity, unit) {
  return { kind: "gcd", agent, entity, unit };
}
function nthPart(agent) {
  return { kind: "nth-part", agent };
}
function nthPartFactor(agent) {
  return { kind: "nth-factor", agent };
}
function rate(agent, quantity, entity, entityBase, baseQuantity = 1) {
  return { kind: "rate", agent: normalizeToAgent(agent), quantity, baseQuantity, entity: toEntity(entity), entityBase: toEntity(entityBase) };
}
function proportion(inverse, entities) {
  return { kind: "proportion", inverse, entities };
}
function primeFactors(numbers) {
  return { kind: "common-sense", description: `rozklad na prvo\u010D\xEDsla:${primeFactorization(numbers).join(",")}` };
}
function commonSense(description) {
  return { kind: "common-sense", description };
}
function compareRule(a, b) {
  const aEntity = toEntity(a.entity);
  const bEntity = toEntity(b.entity);
  if (!isSameEntity(aEntity, bEntity)) {
    throw `Mismatch entity ${aEntity.entity} ${aEntity.unit ?? ""}, ${bEntity.entity} ${bEntity.unit ?? ""}`;
  }
  if (equalAgent(a.agent, b.agentB)) {
    return {
      ...a,
      agent: [b.agentA],
      quantity: isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity + b.quantity : wrapToQuantity(`a.quantity + b.quantity`, { a, b })
    };
  } else if (equalAgent(a.agent, b.agentA)) {
    return {
      ...a,
      agent: [b.agentB],
      quantity: isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity + -1 * b.quantity : wrapToQuantity(`a.quantity + -1 * b.quantity`, { a, b })
    };
  }
  throw `No matching agents ${a.agent, b.agentA, b.agentB}`;
}
function inferCompareRule(a, b) {
  const result = compareRule(a, b);
  return {
    name: compareRule.name,
    inputParameters: extractKinds(a, b),
    question: `${computeQuestion(result.quantity)} ${equalAgent(a.agent, b.agentB) ? b.agentA : b.agentB}${formatEntity(toEntity(result.entity))}?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} ${b.quantity > 0 ? " + " : " - "} ${formatNumber(abs(b.quantity))} `, result: formatNumber(result.quantity), ok: equalAgent(a.agent, b.agentB) },
      { tex: `${formatNumber(a.quantity)} ${b.quantity > 0 ? " - " : " + "} ${formatNumber(abs(b.quantity))} `, result: formatNumber(result.quantity), ok: equalAgent(a.agent, b.agentA) }
    ] : []
  };
}
function angleCompareRule(a, b) {
  return {
    kind: "cont",
    agent: equalAgent(a.agent, b.agentB) ? [b.agentA] : [b.agentB],
    quantity: computeOtherAngle(a, b.relationship),
    entity: toEntity(a.entity).entity,
    unit: a.kind === "cont" ? a.unit : a.entity.unit
  };
}
function inferAngleCompareRule(a, b) {
  const result = angleCompareRule(a, b);
  return {
    name: angleCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: `Vypo\u010Dti ${equalAgent(a.agent, b.agentB) ? [b.agentA] : [b.agentB]}? ${b.agentA} je ${formatAngle(b.relationship)} k ${b.agentB}.`,
    result,
    options: isNumber(result.quantity) ? [
      { tex: `90 - ${a.quantity} `, result: formatNumber(result.quantity), ok: b.relationship == "complementary" },
      { tex: `180 - ${a.quantity} `, result: formatNumber(result.quantity), ok: b.relationship == "supplementary" || b.relationship == "sameSide" },
      { tex: `180 - 2 * ${a.quantity} `, result: formatNumber(result.quantity), ok: b.relationship == "isosceles-triangle-at-the-apex" },
      { tex: `(180 - ${a.quantity})/2`, result: formatNumber(result.quantity), ok: b.relationship == "isosceles-triangle-at-the-base" },
      { tex: `${a.quantity}`, result: formatNumber(result.quantity), ok: b.relationship != "supplementary" && b.relationship != "complementary" && b.relationship != "sameSide" }
    ] : []
  };
}
function toPartWholeCompareRule(a, b) {
  if (a.whole != b.whole) {
    throw `Mismatch entity ${a.whole}, ${b.whole} `;
  }
  return {
    kind: "comp-ratio",
    agentB: b.part,
    agentA: a.part,
    ratio: isNumber(a.ratio) && isNumber(b.ratio) ? a.ratio / b.ratio : wrapToRatio(`a.ratio / b.ratio`, { a, b })
  };
}
function inferToPartWholeCompareRule(a, b) {
  const result = toPartWholeCompareRule(a, b);
  return {
    name: toPartWholeCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}. Kolikr\xE1t?`,
    result,
    options: isNumber(a.ratio) && isNumber(b.ratio) ? [
      {
        tex: `${formatRatio(a.ratio)} / ${formatRatio(b.ratio)}`,
        result: formatRatio(a.ratio / b.ratio),
        ok: true
      },
      { tex: `${formatRatio(b.ratio)} / ${formatRatio(a.ratio)}`, result: formatRatio(b.ratio / a.ratio), ok: false }
    ] : []
  };
}
function partWholeCompareRule(b, a) {
  if (!(a.part == b.agentA || a.part == b.agentB)) {
    throw `Mismatch agent ${a.part} any of ${b.agentA}, ${b.agentB}`;
  }
  if (a.part == b.agentB) {
    return {
      kind: "ratio",
      whole: a.whole,
      part: b.agentA,
      ratio: isNumber(a.ratio) && isNumber(b.ratio) ? b.ratio >= 0 ? a.ratio * b.ratio : a.ratio / abs(b.ratio) : wrapToRatio(`a.ratio * b.ratio`, { a, b })
    };
  } else if (a.part == b.agentA) {
    return {
      kind: "ratio",
      whole: a.whole,
      part: b.agentB,
      ratio: isNumber(a.ratio) && isNumber(b.ratio) ? b.ratio > 0 ? a.ratio / b.ratio : a.ratio * abs(b.ratio) : wrapToRatio(`a.ratio / b.ratio`, { a, b })
    };
  }
}
function inferPartWholeCompareRule(b, a) {
  const result = partWholeCompareRule(b, a);
  return {
    name: partWholeCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: `${computeQuestion(result.ratio)} ${a.part == b.agentB ? b.agentA : b.agentB}?`,
    result,
    options: isNumber(a.ratio) && isNumber(b.ratio) ? [
      { tex: `${formatRatio(a.ratio)} * ${formatRatio(abs(b.ratio))}`, result: formatRatio(a.ratio * b.ratio), ok: a.part == b.agentB && b.ratio >= 0 || a.part == b.agentA && b.ratio < 0 },
      { tex: `${formatRatio(a.ratio)} / ${formatRatio(abs(b.ratio))}`, result: formatRatio(a.ratio / b.ratio), ok: a.part == b.agentA && b.ratio >= 0 || a.part == b.agentB && b.ratio < 0 }
    ] : []
  };
}
function transitiveRatioCompareRule(a, b) {
  if (a.agentB === b.agentA) {
    return {
      kind: "comp-ratio",
      agentA: a.agentA,
      agentB: b.agentB,
      ratio: isNumber(a.ratio) && isNumber(b.ratio) ? abs(a.ratio) * abs(b.ratio) : wrapToRatio(`abs(a.ratio) * abs(b.ratio)`, { a, b }),
      asPercent: a.asPercent && b.asPercent
    };
  } else if (a.agentB === b.agentB) {
    return {
      kind: "comp-ratio",
      agentA: a.agentA,
      agentB: b.agentA,
      ratio: isNumber(a.ratio) && isNumber(b.ratio) ? abs(a.ratio) * 1 / abs(b.ratio) : wrapToRatio(`abs(a.ratio) * 1 / abs(b.ratio)`, { a, b }),
      asPercent: a.asPercent && b.asPercent
    };
  } else if (a.agentA === b.agentA) {
    return {
      kind: "comp-ratio",
      agentA: a.agentB,
      agentB: b.agentB,
      ratio: isNumber(a.ratio) && isNumber(b.ratio) ? 1 / abs(a.ratio) * abs(b.ratio) : wrapToRatio(`1 / abs(a.ratio) * abs(b.ratio)`, { a, b }),
      asPercent: a.asPercent && b.asPercent
    };
  } else if (a.agentA === b.agentB) {
    return {
      kind: "comp-ratio",
      agentA: a.agentB,
      agentB: b.agentA,
      ratio: isNumber(a.ratio) && isNumber(b.ratio) ? 1 / abs(a.ratio) * 1 / abs(b.ratio) : wrapToRatio(`1 / abs(a.ratio) * 1 / abs(b.ratio)`, { a, b }),
      asPercent: a.asPercent && b.asPercent
    };
  } else {
    throw `Mismatch agent ${a.agentA}, ${a.agentB} any of ${b.agentA}, ${b.agentB}`;
  }
}
function transitiveRatiosCompareRule(a, b) {
  if (a.ratios.length != 2 || b.ratios.length != 2) {
    throw "Only two part ratios is supported.";
  }
  if (!areNumbers(a.ratios) || !areNumbers(b.ratios)) {
    throw "ratios are not supported by non quantity types";
  }
  const aAgentA = a.parts[0];
  const aAgentB = a.parts[1];
  const bAgentA = b.parts[0];
  const bAgentB = b.parts[1];
  const aRatios = a.ratios;
  const bRatios = b.ratios;
  if (aAgentB === bAgentA) {
    const shared = [aRatios[1], bRatios[0]];
    const factorA = aRatios[0];
    const factorB = bRatios[1];
    return {
      kind: "ratios",
      whole: a.whole,
      parts: [aAgentA, bAgentB],
      ratios: [lcdCalc(shared) / shared[0] * factorA, lcdCalc(shared) / shared[1] * factorB]
    };
  } else if (aAgentB === bAgentB) {
    const shared = [aRatios[1], bRatios[1]];
    const factorA = aRatios[0];
    const factorB = bRatios[0];
    return {
      kind: "ratios",
      whole: a.whole,
      parts: [aAgentA, bAgentA],
      ratios: [lcdCalc(shared) / shared[0] * factorA, lcdCalc(shared) / shared[1] * factorB]
    };
  } else if (aAgentA === bAgentA) {
    const shared = [aRatios[0], bRatios[0]];
    const factorA = aRatios[1];
    const factorB = bRatios[1];
    return {
      kind: "ratios",
      whole: a.whole,
      parts: [aAgentB, bAgentB],
      ratios: [lcdCalc(shared) / shared[0] * factorA, lcdCalc(shared) / shared[1] * factorB]
    };
  } else if (aAgentA === bAgentB) {
    const shared = [aRatios[0], bRatios[1]];
    const factorA = aRatios[1];
    const factorB = bRatios[0];
    return {
      kind: "ratios",
      whole: a.whole,
      parts: [aAgentB, bAgentA],
      ratios: [lcdCalc(shared) / shared[0] * factorA, lcdCalc(shared) / shared[1] * factorB]
    };
  } else {
    throw `Mismatch agent ${aAgentA}, ${aAgentB} any of ${bAgentA}, ${bAgentB}`;
  }
}
function inferTransitiveRatioCompareRule(a, b) {
  const result = transitiveRatioCompareRule(a, b);
  return {
    name: transitiveRatioCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}?`,
    result,
    options: isNumber(a.ratio) && isNumber(b.ratio) && isNumber(result.ratio) ? [
      { tex: `${formatRatio(abs(a.ratio))} * ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentB === b.agentA },
      { tex: `${formatRatio(abs(a.ratio))} / ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentB === b.agentB },
      { tex: `1/${formatRatio(abs(a.ratio))} * ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentA === b.agentA },
      { tex: `1/${formatRatio(abs(a.ratio))} / ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentA === b.agentB }
    ] : []
  };
}
function inferTransitiveRatiosCompareRule(a, b) {
  const result = transitiveRatiosCompareRule(a, b);
  return {
    name: transitiveRatiosCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: `Porovnej ${result.parts[0]} a ${result.parts[0]}?`,
    result,
    options: areNumbers(a.ratios) && areNumbers(b.ratios) && areNumbers(result.ratios) ? [
      // { tex: `${formatRatio(abs(a.ratio))} * ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentB === b.agentA },
      // { tex: `${formatRatio(abs(a.ratio))} / ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentB === b.agentB },
      // { tex: `1/${formatRatio(abs(a.ratio))} * ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentA === b.agentA },
      // { tex: `1/${formatRatio(abs(a.ratio))} / ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentA === b.agentB }
    ] : []
  };
}
function convertRatioCompareToRatioRule(b) {
  if (!isNumber(b.ratio)) {
    throw "convertRatioCompareToRatioRule does not non quantity";
  }
  const whole = b.ratio > 1 ? b.agentA : b.agentB;
  return { kind: "ratio", whole, part: whole == b.agentB ? b.agentA : b.agentB, ratio: whole == b.agentA ? abs(b.ratio) : abs(1 / b.ratio) };
}
function inferConvertRatioCompareToRatioRule(b) {
  const result = convertRatioCompareToRatioRule(b);
  return {
    name: convertRatioCompareToRatioRule.name,
    inputParameters: extractKinds(b),
    question: `Vyj\xE1d\u0159i ${result.part} jako \u010D\xE1st z ${result.whole}?`,
    result,
    options: isNumber(result.ratio) && isNumber(b.ratio) ? [
      { tex: `${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: result.whole == b.agentA },
      { tex: `1 / ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: result.whole == b.agentB }
    ] : []
  };
}
function convertRatioCompareToTwoPartRatioRule(b, a) {
  if (!isNumber(b.ratio)) {
    throw "convertToPartToPartRatios does not non quantity";
  }
  return { kind: "ratios", whole: a.whole, parts: [b.agentA, b.agentB], ratios: [abs(b.ratio), 1] };
}
function inferConvertRatioCompareToTwoPartRatioRule(b, a, last2) {
  const tempResult = convertRatioCompareToTwoPartRatioRule(b, a);
  if (!isNumber(b.ratio) || !areNumbers(tempResult.ratios)) {
    throw "convertToPartToPartRatios does not support expressions";
  }
  const result = {
    ...tempResult,
    ratios: last2 != null ? ratiosToBaseForm(tempResult.ratios) : tempResult.ratios
  };
  return {
    name: convertRatioCompareToTwoPartRatioRule.name,
    inputParameters: extractKinds(b),
    question: `Vyj\xE1d\u0159i pom\u011Brem \u010D\xE1st\xED ${[b.agentA, b.agentB].join(":")}?`,
    result,
    options: areNumbers(result.ratios) ? [
      { tex: `${formatRatio(abs(b.ratio))}`, result: result.ratios.map((d) => formatRatio(d)).join(":"), ok: true },
      { tex: `1 / ${formatRatio(abs(b.ratio))}`, result: result.ratios.map((d) => formatRatio(d)).join(":"), ok: false }
    ] : []
  };
}
function convertRatioCompareToRatiosRule(arr, a) {
  const numbers = arr.map((d) => d.ratio);
  if (!areNumbers(numbers)) {
    throw "convertRatioCompareToRatiosRule does not non quantity";
  }
  return { kind: "ratios", whole: a.whole, parts: arr.map((d) => d.agentA).concat(arr[0].agentB), ratios: numbers.map((d) => abs(d)).concat(1) };
}
function inferConvertRatioCompareToRatiosRule(arr, a, last2) {
  const numbers = arr.map((d) => d.ratio);
  const tempResult = convertRatioCompareToRatiosRule(arr, a);
  if (!areNumbers(numbers) || !areNumbers(tempResult.ratios)) {
    throw "convertRatioCompareToRatiosRule does not support expressions";
  }
  const result = {
    ...tempResult,
    ratios: last2 != null ? ratiosToBaseForm(tempResult.ratios) : tempResult.ratios
  };
  return {
    name: convertRatioCompareToRatiosRule.name,
    inputParameters: [],
    question: `Vyj\xE1d\u0159i pom\u011Brem \u010D\xE1st\xED ${tempResult.parts.join(":")}?`,
    result,
    options: areNumbers(result.ratios) ? [
      { tex: `${numbers.map((d) => formatRatio(abs(d)))}`, result: result.ratios.map((d) => formatRatio(d)).join(":"), ok: true },
      { tex: `1 / ${numbers.map((d) => formatRatio(abs(d)))}`, result: result.ratios.map((d) => formatRatio(d)).join(":"), ok: false }
    ] : []
  };
}
function unitConvertFactors(aUnit, b) {
  const destination = helpers.unitAnchor(aUnit);
  const origin = helpers.unitAnchor(b.unit);
  const convertFactor = destination >= origin ? destination / origin : origin / destination;
  return { destination, origin, convertFactor };
}
function convertToUnitRule(a, b) {
  if (a.unit == null) {
    throw `Missing unit ${a.kind === "cont" ? a.agent : `${a.agentA} to ${a.agentB}`} a ${a.entity}`;
  }
  const { destination, origin, convertFactor } = unitConvertFactors(a.unit, b);
  return {
    ...a,
    quantity: isNumber(a.quantity) ? helpers.convertToUnit(a.quantity, a.unit, b.unit) : destination >= origin ? wrapToQuantity(`a.quantity * ${convertFactor}`, { a }) : wrapToQuantity(`a.quantity / ${convertFactor}`, { a }),
    unit: b.unit
  };
}
function inferConvertToUnitRule(a, b) {
  const result = convertToUnitRule(a, b);
  const { destination, origin, convertFactor } = unitConvertFactors(a.unit, b);
  return {
    name: convertToUnitRule.name,
    inputParameters: extractKinds(a, b),
    question: isNumber(a.quantity) ? `P\u0159eve\u010F ${formatNumber(a.quantity)} ${formatEntity(a)} na ${b.unit}.` : `P\u0159eve\u010F na ${b.unit}.`,
    result,
    options: isNumber(a.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} * ${formatNumber(convertFactor)}`, result: formatNumber(result.quantity), ok: destination >= origin },
      { tex: `${formatNumber(a.quantity)} / ${formatNumber(convertFactor)}`, result: formatNumber(result.quantity), ok: destination < origin }
    ] : []
  };
}
function convertToUnitAsRate(a, b) {
  const isBaseEntity = b.entity === a.entityBase.entity;
  const entityToConvert = isBaseEntity ? a.entityBase : a.entity;
  if (entityToConvert.unit == null) {
    throw `Missing unit ${a.agent} a ${entityToConvert.entity}`;
  }
  const { destination, origin, convertFactor } = unitConvertFactors(entityToConvert.unit, b);
  const unit = b.unit;
  const entity = isBaseEntity ? a.entity : { ...a.entity, unit };
  const entityBase = isBaseEntity ? { ...a.entityBase, unit } : a.entityBase;
  const quantity = isBaseEntity ? isNumber(a.baseQuantity) ? helpers.convertToUnit(a.baseQuantity, entityToConvert.unit, b.unit) : destination >= origin ? wrapToQuantity(`a.baseQuantity * ${convertFactor}`, { a }) : wrapToQuantity(`a.baseQuantity / ${convertFactor}`, { a }) : isNumber(a.quantity) ? helpers.convertToUnit(a.quantity, entityToConvert.unit, b.unit) : destination >= origin ? wrapToQuantity(`a.quantity * ${convertFactor}`, { a }) : wrapToQuantity(`a.quantity / ${convertFactor}`, { a });
  return {
    kind: "rate",
    agent: a.agent,
    asRatio: a.asRatio,
    entity,
    entityBase,
    quantity: isBaseEntity ? a.quantity : quantity,
    baseQuantity: isBaseEntity ? quantity : a.baseQuantity
  };
}
function inferConvertToUnitAsRate(a, b) {
  const result = convertToUnitAsRate(a, b);
  const isBaseEntity = b.entity === a.entityBase.entity;
  const entityToConvert = isBaseEntity ? a.entityBase : a.entity;
  const { destination, origin, convertFactor } = unitConvertFactors(a.entityBase.unit, b);
  return {
    name: convertToUnitRule.name,
    inputParameters: extractKinds(a, b),
    question: isNumber(a.quantity) && isNumber(a.baseQuantity) ? `P\u0159eve\u010F ${formatNumber(isBaseEntity ? a.baseQuantity : a.quantity)} ${formatEntity(entityToConvert)} na ${b.unit}.` : `P\u0159eve\u010F na ${b.unit}.`,
    result,
    options: isNumber(a.quantity) && isNumber(a.baseQuantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(isBaseEntity ? a.baseQuantity : a.quantity)} * ${formatNumber(convertFactor)}`, result: formatNumber(result.quantity), ok: destination >= origin },
      { tex: `${formatNumber(isBaseEntity ? a.baseQuantity : a.quantity)} / ${formatNumber(convertFactor)}`, result: formatNumber(result.quantity), ok: destination < origin }
    ] : []
  };
}
function roundToRule(a, b) {
  const order = b.order ?? 1;
  if (order <= 0) {
    throw new Error("Order must be positive");
  }
  return {
    ...a,
    quantity: isNumber(a.quantity) ? Math.round(a.quantity / order) * order : wrapToQuantity(`${order} * floor((a.quantity + ${Math.round(order / 2)})/${order})`, { a })
    //@TODO - fix usage of the b.order in expression
  };
}
function inferRoundToRule(a, b) {
  const result = roundToRule(a, b);
  return {
    name: roundToRule.name,
    inputParameters: extractKinds(a, b),
    question: isNumber(a.quantity) ? `Zaokrouhli ${formatNumber(a.quantity)} ${formatEntity(a)} na ${formatOrder(b.order)}.` : `Zaokrouhli na ${formatOrder(b.order)}.`,
    result,
    options: isNumber(a.quantity) && isNumber(result.quantity) ? [] : []
  };
}
function inferFloorToRule(a, b) {
  const result = {
    ...a,
    quantity: isNumber(a.quantity) ? Math.floor(a.quantity) : wrapToQuantity(`floor(a.quantity)`, { a })
  };
  return {
    name: "floorRule",
    inputParameters: extractKinds(a, b),
    question: isNumber(a.quantity) ? `Zaokrouhli ${formatNumber(a.quantity)} ${formatEntity(a)} dol\u016F na cel\xE9 \u010D\xEDslo.` : `Zaokrouhli dol\u016F na cel\xE9 \u010D\xEDslo.`,
    result,
    options: isNumber(a.quantity) && isNumber(result.quantity) ? [] : []
  };
}
function inferCeilToRule(a, b) {
  const result = {
    ...a,
    quantity: isNumber(a.quantity) ? Math.ceil(a.quantity) : wrapToQuantity(`ceil(a.quantity)`, { a })
  };
  return {
    name: "ceilRule",
    inputParameters: extractKinds(a, b),
    question: isNumber(a.quantity) ? `Zaokrouhli ${formatNumber(a.quantity)} ${formatEntity(a)} nahoru na cel\xE9 \u010D\xEDslo.` : `Zaokrouhli nahoru na cel\xE9 \u010D\xEDslo.`,
    result,
    options: isNumber(a.quantity) && isNumber(result.quantity) ? [] : []
  };
}
function inferInvertToRule(a, b) {
  const result = {
    ...a,
    quantity: isNumber(a.quantity) ? a.quantity * -1 : wrapToQuantity(`a.quantity * -1`, { a })
  };
  return {
    name: "invertRule",
    inputParameters: extractKinds(a, b),
    question: isNumber(a.quantity) ? `P\u0159eve\u010F ${formatNumber(a.quantity)} ${formatEntity(a)} na opa\u010Dnou hodnotu.` : `P\u0159eve\u010F na opa\u010Dnou hodnotu.`,
    result,
    options: isNumber(a.quantity) && isNumber(result.quantity) ? [] : []
  };
}
function computeQuantityByRatioBase(a, b) {
  return isNumber(a.quantity) && isNumber(b.ratio) ? b.ratio >= 0 ? a.quantity * b.ratio : a.quantity / abs(b.ratio) : isNumber(b.ratio) ? b.ratio >= 0 ? wrapToQuantity(`a.quantity * b.ratio`, { a, b }) : wrapToQuantity(`a.quantity / abs(b.ratio)`, { a, b }) : wrapToQuantity(`a.quantity * b.ratio`, { a, b });
}
function computeQuantityByRatioPart(a, b) {
  return isNumber(a.quantity) && isNumber(b.ratio) ? b.ratio > 0 ? a.quantity / b.ratio : a.quantity * abs(b.ratio) : isNumber(b.ratio) ? b.ratio > 0 ? wrapToQuantity(`a.quantity / b.ratio`, { a, b }) : wrapToQuantity(`a.quantity * abs(b.ratio)`, { a, b }) : wrapToQuantity(`a.quantity / b.ratio`, { a, b });
}
function ratioCompareRule(a, b, nthPart2) {
  let result;
  if (equalAgent(a.agent, b.agentB) || a.entity == b.agentB) {
    result = {
      agent: equalAgent(a.agent, b.agentB) ? mergeAgent(b.agentB, b.agentA, a.agent) : a.agent,
      entity: a.entity == b.agentB ? b.agentA : a.entity,
      quantity: computeQuantityByRatioBase(a, b)
    };
  } else if (equalAgent(a.agent, b.agentA) || a.entity == b.agentA) {
    result = {
      agent: equalAgent(a.agent, b.agentA) ? mergeAgent(b.agentA, b.agentB, a.agent) : a.agent,
      entity: a.entity == b.agentA ? b.agentB : a.entity,
      quantity: computeQuantityByRatioPart(a, b)
    };
  } else if (b.agentA == nthPart2?.agent) {
    result = {
      agent: mergeAgent(b.agentB, b.agentA, a.agent),
      quantity: isNumber(a.quantity) && isNumber(b.ratio) ? a.quantity / (abs(b.ratio) + 1) * abs(b.ratio) : wrapToQuantity(`a.quantity / (abs(b.ratio) + 1) * abs(b.ratio)`, { a, b })
    };
  } else {
    result = {
      agent: mergeAgent(b.agentA, b.agentB, a.agent),
      quantity: isNumber(a.quantity) && isNumber(b.ratio) ? a.quantity / (Math.abs(b.ratio) + 1) : wrapToQuantity(`a.quantity / (abs(b.ratio) + 1)`, { a, b })
    };
  }
  return { ...a, ...result };
}
function inferRatioCompareRule(a, b, nthPart2) {
  const result = ratioCompareRule(a, b, nthPart2);
  return {
    name: ratioCompareRule.name,
    inputParameters: extractKinds(a, b, nthPart2),
    question: `${computeQuestion(result.quantity)} ${result.agent} ${result.kind === "rate" ? formatEntity(result.entity) : formatEntity(result)}?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.ratio) && isNumber(result.quantity) ? [
      {
        tex: `${formatNumber(a.quantity)} * ${formatRatio(abs(b.ratio))} `,
        result: formatNumber(a.quantity * b.ratio),
        ok: [a.agent, a.entity].flat().includes(b.agentB) && b.ratio >= 0 || [a.agent, a.entity].includes(b.agentA) && b.ratio < 0
      },
      {
        tex: `${formatNumber(a.quantity)} / ${formatRatio(abs(b.ratio))}`,
        result: formatNumber(a.quantity / b.ratio),
        ok: [a.agent, a.entity].flat().includes(b.agentA) && b.ratio >= 0 || [a.agent, a.entity].includes(b.agentB) && b.ratio < 0
      },
      {
        tex: `${formatNumber(a.quantity)} / (${formatRatio(abs(b.ratio))} + 1)`,
        result: formatNumber(result.quantity),
        ok: ![a.agent, a.entity].flat().includes(b.agentA) && ![a.agent, a.entity].includes(b.agentB) && b.agentA !== nthPart2?.agent
      },
      {
        tex: `${formatNumber(a.quantity)} / (${formatRatio(abs(b.ratio))} + 1) * ${formatRatio(abs(b.ratio))}`,
        result: formatNumber(result.quantity),
        ok: b.agentA == nthPart2?.agent
      }
    ] : []
  };
}
function transferRule(a, b, transferOrder) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  const plus = isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity + b.quantity : wrapToQuantity(`a.quantity + b.quantity`, { a, b });
  const minus = isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity - b.quantity : wrapToQuantity(`a.quantity - b.quantity`, { a, b });
  const quantity = transferOrder === "before" ? equalAgent(a.agent, b.agentSender.name) ? plus : minus : equalAgent(a.agent, b.agentSender.name) ? minus : plus;
  const newAgent = equalAgent(a.agent, b.agentReceiver.name) ? getAgentName(b.agentReceiver, transferOrder) : equalAgent(a.agent, b.agentSender.name) ? getAgentName(b.agentSender, transferOrder) : a.agent;
  return { kind: "cont", agent: normalizeToAgent(newAgent), quantity, entity: a.entity };
}
function inferTransferRule(a, b, transferOrder) {
  const result = transferRule(a, b, transferOrder);
  return {
    name: transferRule.name,
    inputParameters: extractKinds(a, b),
    question: `${computeQuestion(result.quantity)} ${a.agent}${formatEntity(result)}?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} ${transferOrder === "before" && equalAgent(a.agent, b.agentSender.name) ? " + " : " - "} ${formatNumber(abs(b.quantity))}`, result: formatNumber(result.quantity), ok: equalAgent(a.agent, b.agentSender.name) },
      { tex: `${formatNumber(a.quantity)} ${transferOrder !== "before" && equalAgent(a.agent, b.agentSender.name) ? " - " : " + "} ${formatNumber(abs(b.quantity))}`, result: formatNumber(result.quantity), ok: equalAgent(a.agent, b.agentReceiver.name) }
    ] : []
  };
}
function deltaRule(a, b, transferOrder) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  const plus = isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity + b.quantity : wrapToQuantity(`a.quantity + b.quantity`, { a, b });
  const minus = isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity - b.quantity : wrapToQuantity(`a.quantity - b.quantity`, { a, b });
  const quantity = transferOrder === "before" ? minus : plus;
  const agent = b.agent.name;
  return { kind: "cont", agent: [agent], quantity, entity: a.entity };
}
function inferDeltaRule(a, b, transferOrder) {
  const result = deltaRule(a, b, transferOrder);
  return {
    name: deltaRule.name,
    inputParameters: extractKinds(a, b),
    question: `${computeQuestion(result.quantity)} ${result.agent}${formatEntity(result)}?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} ${transferOrder === "before" ? " - " : " + "} ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: true },
      { tex: `${formatNumber(a.quantity)} ${transferOrder == "before" ? " + " : " - "} ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: false }
    ] : []
  };
}
function partWholeComplementRule(a, b) {
  return {
    kind: "ratio",
    whole: b.whole,
    ratio: isNumber(b.ratio) ? 1 - b.ratio : wrapToRatio(`1 - b.ratio`, { a, b }),
    part: a.part,
    asPercent: b.asPercent
  };
}
function inferPartWholeComplementRule(a, b) {
  const result = partWholeComplementRule(a, b);
  return {
    name: partWholeComplementRule.name,
    inputParameters: extractKinds(a, b),
    question: `Vyj\xE1d\u0159i ${b.asPercent ? "procentem" : "pom\u011Brem"} ${result.part} z ${result.whole}?`,
    result,
    options: isNumber(b.ratio) ? [
      { tex: `${formatRatio(1, b.asPercent)} - ${formatRatio(b.ratio, b.asPercent)}`, result: formatRatio(1 - b.ratio, b.asPercent), ok: true },
      { tex: `${formatRatio(b.ratio, b.asPercent)} - ${formatRatio(1, b.asPercent)}`, result: formatRatio(b.ratio - 1, b.asPercent), ok: false }
    ] : []
  };
}
function convertTwoPartRatioToRatioCompareRule(b, { agent, asPercent }) {
  if (!(b.ratios.length === 2 && b.parts.length === 2)) {
    throw `Part to part ratio has to have exactly two parts.`;
  }
  const agentBaseIndex = agent != null ? b.parts.indexOf(agent) : 1;
  if (agentBaseIndex === -1) {
    throw `Part not found ${agent}, expecting ${b.parts.join()}.`;
  }
  const agentAIndex = agentBaseIndex === 0 ? 1 : 0;
  return {
    kind: "comp-ratio",
    agentA: b.parts[agentAIndex],
    agentB: b.parts[agentBaseIndex],
    ratio: areNumbers(b.ratios) ? b.ratios[agentAIndex] / b.ratios[agentBaseIndex] : wrapToRatio(`b.ratios[${agentAIndex}] / b.ratios[${agentBaseIndex}]`, { b }),
    asPercent
  };
}
function inferConvertTwoPartRatioToRatioCompareRule(b, { agent, asPercent }) {
  const result = convertTwoPartRatioToRatioCompareRule(b, { agent, asPercent });
  return {
    name: convertTwoPartRatioToRatioCompareRule.name,
    inputParameters: extractKinds(b),
    question: `Porovnej ${result.agentA} a ${result.agentB}?`,
    result,
    options: [
      // { tex: `${formatRatio(1, b.asPercent)} - ${formatRatio(b.ratio, b.asPercent)}`, result: formatRatio(1 - b.ratio, b.asPercent), ok: true },
      // { tex: `${formatRatio(b.ratio, b.asPercent)} - ${formatRatio(1, b.asPercent)}`, result: formatRatio(b.ratio - 1, b.asPercent), ok: false },
    ]
  };
}
function convertPartWholeToRatioCompareRule(a, agent) {
  return {
    kind: "comp-ratio",
    agentA: a.part,
    agentB: agent,
    ratio: isNumber(a.ratio) ? a.ratio / (1 - a.ratio) : wrapToRatio(`a.ratio / (1 - a.ratio)`, { a }),
    asPercent: a.asPercent
  };
}
function inferConvertPartWholeToRatioCompareRule(a, b) {
  const result = convertPartWholeToRatioCompareRule(a, b.agent);
  return {
    name: convertPartWholeToRatioCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}?`,
    result,
    options: isNumber(a.ratio) && isNumber(result.ratio) ? [
      { tex: `${formatRatio(a.ratio, a.asPercent)} / (${formatRatio(1, a.asPercent)} - ${formatRatio(a.ratio, a.asPercent)})`, result: formatRatio(result.ratio, result.asPercent), ok: true },
      { tex: `${formatRatio(1, a.asPercent)} - ${formatRatio(a.ratio, a.asPercent)}`, result: formatRatio(result.ratio, result.asPercent), ok: false }
    ] : []
  };
}
function togglePartWholeAsPercentRule(b) {
  return {
    ...b,
    asPercent: !!!b.asPercent
  };
}
function inferTogglePartWholeAsPercentRule(b) {
  const result = togglePartWholeAsPercentRule(b);
  return {
    name: togglePartWholeAsPercentRule.name,
    inputParameters: extractKinds(b),
    question: `Vyj\xE1d\u0159i ${!b.asPercent ? "procentem" : "pom\u011Brem"}?`,
    result,
    options: isNumber(b.ratio) && isNumber(result.ratio) ? [
      { tex: `${formatRatio(b.ratio, b.asPercent)} * 100`, result: formatRatio(result.ratio, result.asPercent), ok: true },
      { tex: `${formatRatio(b.ratio, b.asPercent)} / 100`, result: formatRatio(result.ratio, result.asPercent), ok: false }
    ] : []
  };
}
function invertRatioCompareRule(b) {
  return {
    kind: "comp-ratio",
    agentA: b.agentB,
    agentB: b.agentA,
    ratio: isNumber(b.ratio) ? 1 / b.ratio : wrapToRatio(`1 / b.ratio`, { b }),
    asPercent: b.asPercent
  };
}
function inferInvertRatioCompareRule(b) {
  const result = invertRatioCompareRule(b);
  return {
    name: invertRatioCompareRule.name,
    inputParameters: extractKinds(b),
    question: `Obra\u0165 porovn\xE1n\xED ${result.agentA} a ${result.agentB}?`,
    result,
    options: isNumber(b.ratio) && isNumber(result.ratio) ? [
      { tex: `1 / ${formatRatio(b.ratio, b.asPercent)}`, result: formatRatio(result.ratio, result.asPercent), ok: true },
      { tex: `${formatRatio(b.ratio, b.asPercent)} / 100`, result: formatRatio(b.ratio - 1, b.asPercent), ok: false }
    ] : []
  };
}
function convertPartToPartToPartWholeRule(a, b, asPercent) {
  if (!b.parts.includes(a.agent)) {
    throw `Missing part ${a.agent} , ${b.parts.join()}.`;
  }
  const index = b.parts.indexOf(a.agent);
  return {
    kind: "ratio",
    whole: b.whole,
    ratio: areNumbers(b.ratios) ? b.ratios[index] / b.ratios.reduce((out, d) => out += d, 0) : wrapToRatio(`b.ratios[${index}] / (${b.ratios.map((d, i) => `x${i + 1}`).join(" + ")})`, { b, ...Object.fromEntries(b.ratios.map((d, i) => [`x${i + 1}`, d])) }),
    part: b.parts[index],
    asPercent
  };
}
function inferConvertPartToPartToPartWholeRule(a, b, last2) {
  const result = convertPartToPartToPartWholeRule(a, b, last2.asPercent);
  const index = b.parts.indexOf(a.agent);
  return {
    name: convertPartToPartToPartWholeRule.name,
    inputParameters: extractKinds(a, b, last2),
    question: `Vyj\xE1d\u0159i ${last2.asPercent ? "procentem" : "pom\u011Brem"} ${result.part} z ${result.whole}?`,
    result,
    options: areNumbers(b.ratios) && isNumber(result.ratio) ? [
      { tex: `${formatNumber(b.ratios[index])} / (${b.ratios.map((d) => formatNumber(d)).join(" + ")})`, result: formatRatio(result.ratio, result.asPercent), ok: true },
      { tex: `${formatNumber(b.ratios[index])} * (${b.ratios.map((d) => formatNumber(d)).join(" + ")})`, result: formatRatio(result.ratio, result.asPercent), ok: false }
    ] : []
  };
}
function ratioCompareToCompareRule(a, b) {
  if (!(a.agentA == b.agentA && a.agentB == b.agentB || a.agentA == b.agentB && a.agentB == b.agentA)) {
    throw "Uncompatible compare rules. Absolute compare agent does not match relative compare agent";
  }
  const agent = a.agentB === b.agentA ? b.agentA : b.agentB;
  if (isNumber(a.ratio) && isNumber(b.quantity)) {
    const quantity = a.agentB === b.agentA ? -1 * b.quantity : b.quantity;
    if (quantity > 0 && a.ratio < 1 || quantity < 0 && a.ratio > 1) {
      throw `Uncompatible compare rules. Absolute compare ${quantity} between ${b.agentA} a ${b.agentB} does not match relative compare ${a.ratio}. `;
    }
  }
  return {
    kind: "cont",
    agent: [agent],
    entity: b.entity,
    unit: b.unit,
    quantity: isNumber(a.ratio) && isNumber(b.quantity) ? abs(b.quantity / (a.ratio - 1)) : wrapToQuantity(`abs(b.quantity / (a.ratio - 1))`, { a, b })
  };
}
function inferRatioCompareToCompareRule(a, b, last2) {
  const result = ratioCompareToCompareRule(a, b);
  return {
    name: ratioCompareToCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: containerQuestion(result),
    result,
    options: isNumber(a.ratio) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(abs(b.quantity))} / ${formatRatio(abs(a.ratio - 1))}`, result: formatNumber(result.quantity), ok: true },
      { tex: `${formatNumber(abs(b.quantity))} / ${formatRatio(abs(1 - a.ratio))}`, result: formatNumber(abs(b.quantity / (1 - a.ratio))), ok: false }
    ] : []
  };
}
function transitiveCompareRule(a, b) {
  if (a.entity != b.agentA && a.entity != b.agentB) {
    throw `Mismatch entity with ${a.agentA} with agents ${b.agentA}, ${b.agentB}`;
  }
  return {
    ...a,
    entity: a.entity == b.agentA ? b.agentB : b.agentA,
    quantity: a.entity == b.agentA ? computeQuantityByRatioPart(a, b) : computeQuantityByRatioBase(a, b)
  };
}
function inferTransitiveCompareRule(a, b) {
  const result = transitiveCompareRule(a, b);
  return {
    name: transitiveCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}. O kolik ${result.entity}?`,
    result,
    options: isNumber(b.ratio) && isNumber(a.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} * ${formatRatio(abs(b.ratio))}`, result: formatNumber(a.quantity * b.ratio), ok: [a.entity].includes(b.agentB) && b.ratio >= 0 || [a.entity].includes(b.agentA) && b.ratio < 0 },
      { tex: `${formatNumber(a.quantity)} / ${formatRatio(abs(b.ratio))}`, result: formatNumber(a.quantity / b.ratio), ok: [a.entity].includes(b.agentA) && b.ratio >= 0 || [a.entity].includes(b.agentB) && b.ratio < 0 }
    ] : []
  };
}
function compRatiosToCompRule(a, b, nthPart2) {
  const aIndex = a.parts.indexOf(b.agentA);
  const bIndex = a.parts.indexOf(b.agentB);
  if (aIndex === -1 || bIndex === -1) {
    throw `Missing parts to compare ${a.parts.join(",")}, required parts ${b.agentA, b.agentB}`;
  }
  if (isNumber(b.quantity) && areNumbers(a.ratios)) {
    const diff = a.ratios[aIndex] - a.ratios[bIndex];
    if (!(diff > 0 && b.quantity > 0 || diff < 0 && b.quantity < 0 || diff == 0 && b.quantity == 0)) {
      throw `Uncompatible compare rules. Absolute compare ${b.quantity} between ${b.agentA} a ${b.agentB} does not match relative compare.`;
    }
  }
  const lastIndex = nthPart2?.agent != null ? a.parts.findIndex((d) => d === nthPart2.agent) : aIndex > bIndex ? aIndex : bIndex;
  const nthPartAgent = a.parts[lastIndex];
  return {
    kind: "cont",
    agent: [nthPartAgent],
    entity: b.entity,
    unit: b.unit,
    quantity: isNumber(b.quantity) && areNumbers(a.ratios) ? abs(b.quantity / (a.ratios[aIndex] - a.ratios[bIndex])) * a.ratios[lastIndex] : wrapToQuantity(`abs(b.quantity / (a.ratios[${aIndex}] - a.ratios[${bIndex}])) * a.ratios[${lastIndex}]`, { a, b })
  };
}
function inferCompRatiosToCompRule(a, b, nthPart2) {
  const result = compRatiosToCompRule(a, b, nthPart2);
  const aIndex = a.parts.indexOf(b.agentA);
  const bIndex = a.parts.indexOf(b.agentB);
  const lastIndex = nthPart2?.agent != null ? a.parts.findIndex((d) => d === nthPart2.agent) : aIndex > bIndex ? aIndex : bIndex;
  return {
    name: compRatiosToCompRule.name,
    inputParameters: extractKinds(a, b, nthPart2),
    question: containerQuestion(result),
    result,
    options: areNumbers(a.ratios) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(abs(b.quantity))} / |${formatNumber(a.ratios[aIndex])} - ${formatNumber(a.ratios[bIndex])}| * ${formatNumber(a.ratios[lastIndex])}`, result: formatNumber(result.quantity), ok: true }
    ] : []
  };
}
function proportionRule(a, b) {
  return {
    ...a,
    ...b.inverse && { ratio: isNumber(a.ratio) ? 1 / a.ratio : wrapToRatio(`1 / a.ratio`, { a }) }
  };
}
function inferProportionRule(a, b) {
  const result = proportionRule(a, b);
  return {
    name: proportionRule.name,
    inputParameters: extractKinds(a, b),
    question: `Jak\xFD je vztah mezi veli\u010Dinami ${b.entities?.join(" a ")}?. Porovnej ${a.agentA} a ${a.agentB}. Kolikr\xE1t?`,
    result,
    options: isNumber(a.ratio) ? [
      { tex: `${formatRatio(a.ratio)}`, result: formatRatio(a.ratio), ok: !b.inverse },
      { tex: `1 / ${formatRatio(a.ratio)}`, result: formatRatio(1 / a.ratio), ok: b.inverse }
    ] : []
  };
}
function proportionTwoPartRatioRule(a, b) {
  if (a.ratios.length != 2) {
    throw "Only two part ratios is supported.";
  }
  return {
    kind: "ratios",
    whole: b.entities[0] == a.whole ? b.entities[1] : b.entities[0],
    parts: a.parts,
    ratios: b.inverse ? a.ratios.reverse() : a.ratios
  };
}
function inferProportionTwoPartRatioRule(a, b) {
  const result = proportionTwoPartRatioRule(a, b);
  return {
    name: proportionTwoPartRatioRule.name,
    inputParameters: extractKinds(a, b),
    question: `Jak\xFD je vztah mezi veli\u010Dinami? ${b.entities?.join(" a ")}`,
    result,
    options: []
  };
}
function invertRatiosRule(a, b) {
  if (!areNumbers(a.ratios)) {
    throw `invertRatiosRule is not support by non quantity type`;
  }
  return {
    kind: "ratios",
    whole: b.agent,
    parts: a.parts,
    ratios: a.ratios.map((d) => 1 / d)
  };
}
function inferInvertRatiosRule(a, b) {
  if (!areNumbers(a.ratios)) {
    throw `invertRatiosRule is not support by non quantity type`;
  }
  const result = mapRationsByFactorRule(invertRatiosRule(a, b), lcdCalc(a.ratios));
  return {
    name: invertRatiosRule.name,
    inputParameters: extractKinds(a, b),
    question: `P\u0159eve\u010F pom\u011Bry na obracen\xE9 hodnoty.`,
    result,
    options: areNumbers(a.ratios) ? [] : []
  };
}
function inferReverseRatiosRule(a, b) {
  const result = {
    ...a,
    ratios: a.ratios.toReversed(),
    parts: a.parts.toReversed()
  };
  return {
    name: "reverseRatiosRule",
    inputParameters: extractKinds(a, b),
    question: `Oto\u010D \u010Dleny pom\u011Bru.`,
    result,
    options: areNumbers(a.ratios) ? [] : []
  };
}
function partToWholeRule(a, b) {
  if (!(matchAgent(b.whole, a) || matchAgent(b.part, a))) {
    throw `Mismatch entity ${[a.agent, a.entity].join()} any of ${[b.whole, b.part].join()}`;
  }
  return matchAgent(b.whole, a) ? {
    kind: "cont",
    agent: [b.part],
    entity: a.entity,
    quantity: isNumber(a.quantity) && isNumber(b.ratio) ? a.quantity * b.ratio : wrapToQuantity(`a.quantity * b.ratio`, { a, b }),
    unit: a.unit
  } : {
    kind: "cont",
    agent: [b.whole],
    entity: a.entity,
    quantity: isNumber(a.quantity) && isNumber(b.ratio) ? a.quantity / b.ratio : wrapToQuantity(`a.quantity / b.ratio`, { a, b }),
    unit: a.unit
  };
}
function inferPartToWholeRule(a, b) {
  const result = partToWholeRule(a, b);
  return {
    name: partToWholeRule.name,
    inputParameters: extractKinds(a, b),
    question: containerQuestion(result),
    result,
    options: isNumber(a.quantity) && isNumber(b.ratio) && isNumber(result.quantity) ? [
      { tex: `${formatRatio(b.ratio)} * ${formatNumber(a.quantity)}`, result: formatNumber(result.quantity), ok: matchAgent(b.whole, a) },
      { tex: `${formatNumber(a.quantity)} / ${formatRatio(b.ratio)}`, result: formatNumber(a.quantity / b.ratio), ok: !matchAgent(b.whole, a) }
    ] : []
  };
}
function rateRule(a, rate2) {
  const aEntity = a.kind == "cont" ? toEntity(a) : a.kind === "quota" ? a.entityQuota : a.entity;
  if (!(isSameEntity(aEntity, rate2.entity) || isSameEntity(aEntity, rate2.entityBase))) {
    throw `Mismatch entity ${formatEntity(aEntity)} any of ${formatEntity(rate2.entity)}, ${formatEntity(rate2.entityBase)}`;
  }
  const isEntityBase2 = isSameEntity(aEntity, rate2.entity);
  const isUnitRate = rate2.baseQuantity === 1;
  return {
    kind: "cont",
    agent: Array.isArray(a.agent) ? mergeAgents(a.agent, rate2.agent) : normalizeToAgent(a.agent),
    entity: isEntityBase2 ? rate2.entityBase.entity : rate2.entity.entity,
    unit: isEntityBase2 ? rate2.entityBase.unit : rate2.entity.unit,
    quantity: isEntityBase2 ? isNumber(a.quantity) && isNumber(rate2.quantity) && isNumber(rate2.baseQuantity) ? a.quantity / (!isUnitRate ? rate2.quantity / rate2.baseQuantity : rate2.quantity) : !isUnitRate ? wrapToQuantity(`a.quantity / (rate.quantity/rate.baseQuantity)`, { a, rate: rate2 }) : wrapToQuantity(`a.quantity / rate.quantity`, { a, rate: rate2 }) : isNumber(a.quantity) && isNumber(rate2.quantity) && isNumber(rate2.baseQuantity) ? a.quantity * (!isUnitRate ? rate2.quantity / rate2.baseQuantity : rate2.quantity) : !isUnitRate ? wrapToQuantity(`a.quantity * (rate.quantity/rate.baseQuantity)`, { a, rate: rate2 }) : wrapToQuantity(`a.quantity * rate.quantity`, { a, rate: rate2 })
  };
}
function inferRateRule(a, rate2) {
  const result = rateRule(a, rate2);
  const aEntity = a.kind == "cont" ? a.entity : a.kind === "quota" ? a.agent : a.entity.entity;
  const isUnitRate = rate2.baseQuantity === 1;
  return {
    name: rateRule.name,
    inputParameters: extractKinds(a, rate2),
    question: containerQuestion(result),
    result,
    options: isNumber(a.quantity) && isNumber(rate2.quantity) && isNumber(result.quantity) && isNumber(rate2.baseQuantity) ? [
      { tex: `${formatNumber(a.quantity)} * ${formatNumber(rate2.quantity)}`, result: formatNumber(result.quantity), ok: isUnitRate && aEntity !== rate2.entity.entity },
      ...!isUnitRate ? [{ tex: `${formatNumber(a.quantity)} * (${formatNumber(rate2.quantity)}/${formatNumber(rate2.baseQuantity)})`, result: formatNumber(result.quantity), ok: !isUnitRate && aEntity !== rate2.entity.entity }] : [],
      { tex: `${formatNumber(a.quantity)} / ${formatNumber(rate2.quantity)}`, result: formatNumber(result.quantity), ok: isUnitRate && aEntity === rate2.entity.entity },
      ...!isUnitRate ? [{ tex: `${formatNumber(a.quantity)} / (${formatNumber(rate2.quantity)}/${formatNumber(rate2.baseQuantity)})`, result: formatNumber(result.quantity), ok: !isUnitRate && aEntity === rate2.entity.entity }] : []
    ] : []
  };
}
function toQuotaRule(a, quota2, last2) {
  const isQuota = isSameEntity(a, quota2);
  const quantity = isNumber(a.quantity) && isNumber(quota2.quantity) ? Math.floor(a.quantity / quota2.quantity) : wrapToQuantity(`floor(a.quantity / quota.quantity)`, { a, quota: quota2 });
  return {
    kind: "quota",
    agent: normalizeToAgent(a.agent),
    entity: isQuota ? last2.entity ?? toEntity("skupin") : toEntity(quota2.entity),
    entityQuota: toEntity(a),
    quantity: isQuota ? quantity : quota2.quantity,
    baseQuantity: 1,
    restQuantity: isNumber(a.quantity) && isNumber(quota2.quantity) ? a.quantity % quota2.quantity : wrapToQuantity(`a.quantity % quota.quantity`, { a, quota: quota2 }),
    moduloType: "floor",
    quotaQuantity: isQuota ? quota2.quantity : quantity
  };
}
function inferToQuotaRule(a, quota2, last2) {
  const result = toQuotaRule(a, quota2, last2);
  const isQuota = isSameEntity(a, quota2);
  if (isNumber(a.quantity) && isNumber(quota2.quantity) && isNumber(result.quantity)) {
    return {
      name: toQuotaRule.name,
      inputParameters: extractKinds(a, quota2),
      question: `Rozd\u011Bl ${formatNumber(a.quantity)} ${formatEntity({ entity: a.entity, unit: a.unit })} postupn\u011B na ${isQuota ? `skupiny velikosti ${formatNumber(quota2.quantity)} ${formatEntity({ entity: quota2.entity, unit: quota2.unit })}` : `${formatNumber(quota2.quantity)} ${formatEntity({ entity: quota2.entity, unit: quota2.unit })}`}`,
      result,
      options: [
        { tex: `${formatNumber(a.quantity)} / ${formatNumber(quota2.quantity)}`, result: formatNumber(result.quantity), ok: true },
        { tex: `${formatNumber(quota2.quantity)} / ${formatNumber(a.quantity)}`, result: formatNumber(result.quantity), ok: false }
      ]
    };
  } else {
    return resultAsQuestion(result, { name: toQuotaRule.name, inputParameters: extractKinds(a, quota2) });
  }
}
function rateQuotaRule(a, rate2, moduloType = "floor") {
  const aEntity = a.entity;
  if (!(aEntity === rate2.entity.entity)) {
    throw `Mismatch entity ${aEntity} any of ${rate2.entity.entity}, ${rate2.entityBase.entity}`;
  }
  const isUnitRate = rate2.baseQuantity === 1;
  let quantities;
  if (moduloType === "ceil") {
    quantities = {
      quantity: isNumber(a.quantity) && isNumber(rate2.quantity) && isNumber(rate2.baseQuantity) ? isUnitRate ? Math.ceil(a.quantity / rate2.quantity) : Math.ceil(a.quantity / rate2.quantity) * rate2.baseQuantity : isUnitRate ? wrapToQuantity(`ceil(a.quantity / rate.quantity)`, { a, rate: rate2 }) : wrapToQuantity(`ceil(a.quantity / rate.quantity) * rate.baseQuantity`, { a, rate: rate2 }),
      restQuantity: isNumber(a.quantity) && isNumber(rate2.quantity) ? a.quantity - rate2.quantity * Math.ceil(a.quantity / rate2.quantity) : wrapToQuantity(`a.quantity - rate.quantity * ceil(a.quantity / rate.quantity)`, { a, rate: rate2 })
    };
  } else if (moduloType === "floor") {
    quantities = {
      quantity: isNumber(a.quantity) && isNumber(rate2.quantity) && isNumber(rate2.baseQuantity) ? isUnitRate ? Math.floor(a.quantity / rate2.quantity) : Math.floor(a.quantity / rate2.quantity) * rate2.baseQuantity : isUnitRate ? wrapToQuantity(`floor(a.quantity / rate.quantity)`, { a, rate: rate2 }) : wrapToQuantity(`floor(a.quantity / rate.quantity) * rate.baseQuantity`, { a, rate: rate2 }),
      restQuantity: isNumber(a.quantity) && isNumber(rate2.quantity) ? a.quantity - rate2.quantity * Math.floor(a.quantity / rate2.quantity) : wrapToQuantity(`a.quantity - rate.quantity * floor(a.quantity / rate.quantity)`, { a, rate: rate2 })
    };
  } else {
    throw `Not supported moduloType:${moduloType}`;
  }
  return {
    kind: "quota",
    agent: normalizeToAgent(a.agent),
    entity: rate2.entityBase,
    entityQuota: rate2.entity,
    quotaQuantity: rate2.quantity,
    quantity: quantities.quantity,
    baseQuantity: rate2.baseQuantity,
    restQuantity: quantities.restQuantity,
    moduloType
  };
}
function inferRateQuotaRule(a, rate2, last2) {
  const result = rateQuotaRule(a, rate2, last2?.moduloType);
  const aEntity = a.entity;
  const isUnitRate = rate2.baseQuantity === 1;
  return {
    name: rateRule.name,
    inputParameters: extractKinds(a, rate2),
    question: isNumber(a.quantity) && isNumber(rate2.quantity) && isNumber(result.quantity) ? `Rozd\u011Bl ${formatNumber(a.quantity)} ${formatEntity({ entity: a.entity, unit: a.unit })} postupn\u011B na skupiny velikosti ${formatNumber(rate2.quantity)} ${formatEntity(rate2.entity)}` : "",
    result,
    options: isNumber(a.quantity) && isNumber(rate2.quantity) && isNumber(result.quantity) && isNumber(rate2.baseQuantity) ? [
      { tex: `floor(${formatNumber(a.quantity)} * ${formatNumber(rate2.quantity)})`, result: formatNumber(result.quantity), ok: isUnitRate && aEntity !== rate2.entity.entity },
      ...!isUnitRate ? [{ tex: `floor(${formatNumber(a.quantity)} / ${formatNumber(rate2.baseQuantity)}) * ${formatNumber(rate2.quantity)}`, result: formatNumber(result.quantity), ok: !isUnitRate && aEntity !== rate2.entity.entity }] : [],
      { tex: `ceil(${formatNumber(a.quantity)} / ${formatNumber(rate2.quantity)})`, result: formatNumber(result.quantity), ok: isUnitRate && aEntity === rate2.entity.entity },
      ...!isUnitRate ? [{ tex: `ceil(${formatNumber(a.quantity)} / ${formatNumber(rate2.quantity)}) * ${formatNumber(rate2.baseQuantity)}`, result: formatNumber(result.quantity), ok: !isUnitRate && aEntity === rate2.entity.entity }] : []
    ] : []
  };
}
function inferRestQuantity(quota2, rest) {
  const result = {
    kind: "cont",
    agent: normalizeToAgent(rest.agent ?? quota2.agent),
    entity: quota2.entityQuota.entity,
    unit: quota2.entityQuota.unit,
    quantity: quota2.restQuantity
  };
  return {
    name: "inferRestQuantity",
    inputParameters: extractKinds(quota2, rest),
    question: containerQuestion(result),
    result,
    options: []
  };
}
function inferQuotaQuantity(quota2, rest) {
  const result = {
    kind: "cont",
    agent: normalizeToAgent(rest.agent ?? quota2.agent),
    entity: quota2.entityQuota.entity,
    unit: quota2.entityQuota.unit,
    quantity: quota2.quotaQuantity
  };
  return {
    name: "inferQuotaQuantity",
    inputParameters: extractKinds(quota2, rest),
    question: containerQuestion(result),
    result,
    options: []
  };
}
function toPartWholeRatio(part, whole, asPercent) {
  const toAgent = (predicate) => {
    const agent = normalizeToAgent(predicate.agent);
    const entities = predicate.kind == "rate" ? [predicate.entityBase.entity] : predicate.kind == "quota" ? [predicate.entityQuota.entity] : [];
    return agent.concat(entities);
  };
  return {
    kind: "ratio",
    part: joinAgent(toAgent(part)),
    whole: joinAgent(toAgent(whole)),
    ratio: isNumber(part.quantity) && isNumber(whole.quantity) ? part.quantity / whole.quantity : wrapToRatio(`part.quantity / whole.quantity`, { part, whole }),
    asPercent
  };
}
function inferToPartWholeRatio(part, whole, last2) {
  const result = toPartWholeRatio(part, whole, last2.asPercent);
  return {
    name: toPartWholeRatio.name,
    inputParameters: extractKinds(part, whole, last2),
    question: `Vyj\xE1d\u0159i ${last2.asPercent ? "procentem" : "pom\u011Brem"} ${part.agent} z ${whole.agent}?`,
    result,
    options: isNumber(part.quantity) && isNumber(whole.quantity) && isNumber(result.ratio) ? [
      { tex: `${formatNumber(whole.quantity)} / ${formatNumber(part.quantity)} ${last2.asPercent ? " * 100" : ""}`, result: last2.asPercent ? formatNumber(result.ratio * 100) : formatRatio(result.ratio), ok: false },
      { tex: `${formatNumber(part.quantity)} / ${formatNumber(whole.quantity)} ${last2.asPercent ? " * 100" : ""}`, result: last2.asPercent ? formatNumber(result.ratio * 100) : formatRatio(result.ratio), ok: true }
    ] : []
  };
}
function compareDiffRuleEx(a, b) {
  const plus = isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity + b.quantity : wrapToQuantity(`a.quantity + b.quantity`, { a, b });
  const minus = isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity - b.quantity : wrapToQuantity(`a.quantity - b.quantity`, { a, b });
  return equalAgent(a.agent, b.minuend) ? minus : plus;
}
function compareDiffRule(a, b) {
  if (!(equalAgent(a.agent, b.minuend) || equalAgent(a.agent, b.subtrahend))) {
    throw `CompareDiff: Mismatch agents ${a.agent} any of ${b.minuend} ${b.subtrahend}`;
  }
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  return {
    kind: "cont",
    agent: equalAgent(a.agent, b.minuend) ? b.subtrahend : b.minuend,
    quantity: compareDiffRuleEx(a, b),
    entity: b.entity
  };
}
function inferCompareDiffRule(a, b) {
  const result = compareDiffRule(a, b);
  return {
    name: compareDiffRule.name,
    inputParameters: extractKinds(a, b),
    question: containerQuestion(result),
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) ? [
      { tex: `${formatNumber(a.quantity)} - ${formatNumber(b.quantity)}`, result: formatNumber(a.quantity - b.quantity), ok: equalAgent(a.agent, b.minuend) },
      { tex: `${formatNumber(a.quantity)} + ${formatNumber(b.quantity)}`, result: formatNumber(a.quantity + b.quantity), ok: !equalAgent(a.agent, b.minuend) }
    ] : []
  };
}
function sumRule(items, b) {
  if (items.every((d) => isRatioPredicate(d))) {
    const bases = items.every((d) => d.kind === "ratio") ? items.map((d) => d.whole) : items.map((d) => d.agentB);
    if (bases.filter(unique).length == bases.length) {
      throw `Sum only part to whole ratio with the same whole ${bases}`;
    }
    ;
    const ratios2 = items.map((d) => d.ratio);
    const ratio2 = areNumbers(ratios2) ? ratios2.reduce((out, d) => out += d, 0) : wrapToRatio(items.map((d, i) => `x${i + 1}.quantity`).join(" + "), Object.fromEntries(items.map((d, i) => [`x${i + 1}`, d])));
    return items.every((d) => d.kind === "ratio") ? { kind: "ratio", whole: bases[0], ratio: ratio2, part: joinAgent(b.wholeAgent), asPercent: items[0].asPercent } : { kind: "comp-ratio", agentA: joinAgent(b.wholeAgent), agentB: bases[0], ratio: ratio2, asPercent: items[0].asPercent };
  } else if (items.every((d) => isQuantityPredicate(d))) {
    if (items.every((d) => isQuotaPredicate(d))) {
      const values = items.map((d) => [d.quantity, d.quotaQuantity]);
      const quantity = areTupleNumbers(values) ? values.reduce((out, [q, quotaQ]) => out += q * quotaQ, 0) : wrapToQuantity(items.map((d, i) => `x${i + 1}.quantity * x${i + 1}.quotaQuantity`).join(" + "), Object.fromEntries(items.map((d, i) => [`x${i + 1}`, d])));
      return {
        kind: "cont",
        agent: normalizeToAgent(b.wholeAgent),
        quantity,
        entity: b.wholeEntity != null ? b.wholeEntity.entity : items[0].entityQuota.entity,
        unit: b.wholeEntity != null ? b.wholeEntity.unit : items[0].entityQuota.unit
      };
    } else {
      const values = items.map((d) => d.quantity);
      const quantity = areNumbers(values) ? values.reduce((out, d) => out += d, 0) : wrapToQuantity(items.map((d, i) => `x${i + 1}.quantity`).join(" + "), Object.fromEntries(items.map((d, i) => [`x${i + 1}`, d])));
      if (items.every((d) => isRatePredicate(d))) {
        const { entity, entityBase } = items[0];
        return { kind: "rate", agent: normalizeToAgent(b.wholeAgent), quantity, entity, entityBase, baseQuantity: 1 };
      } else {
        if (b.kind !== "sum-combine") {
          const itemsEntities = items.map((d) => d.entity);
          if (b.wholeEntity === null && itemsEntities.filter(unique).length !== 1) {
            throw `All predicates should have the same entity ${itemsEntities.map((d) => JSON.stringify(d)).join("")}.`;
          }
        }
        return {
          kind: "cont",
          agent: normalizeToAgent(b.wholeAgent),
          quantity,
          entity: b.wholeEntity != null ? b.wholeEntity.entity : items[0].entity,
          unit: b.wholeEntity != null ? b.wholeEntity.unit : items[0].unit
        };
      }
    }
  }
}
function inferSumRule(items, b) {
  const result = sumRule(items, b);
  const isQuantity = isQuantityPredicate(result);
  return {
    name: sumRule.name,
    inputParameters: extractKinds(...items, b),
    question: result.kind === "cont" ? containerQuestion(result) : result.kind === "rate" ? `${computeQuestion(result.quantity)} ${result.agent}?` : result.kind === "ratio" ? `${computeQuestion(result.ratio)} ${result.part} z ${result.whole}?` : `${computeQuestion(result.ratio)} kolikr\xE1t ${result.agentA} v\xEDce nebo m\xE9n\u011B ne\u017E ${result.agentB}?`,
    result,
    options: items.every((d) => isQuotaPredicate(d)) ? [] : isQuantity && isNumber(result.quantity) || isRatioPredicate(result) && isNumber(result.ratio) ? [
      {
        tex: items.map((d) => isQuantity ? formatNumber(d.quantity) : formatRatio(d.ratio, d.percent)).join(" + "),
        result: isQuantity ? isNumber(result.quantity) ? formatNumber(result.quantity) : "N/A" : isNumber(result.ratio) ? formatRatio(result.ratio, result.asPercent) : "N/A",
        ok: true
      },
      {
        tex: items.map((d) => isQuantity ? formatNumber(d.quantity) : formatRatio(d.ratio, d.percent)).join(" * "),
        result: isQuantity ? isNumber(result.quantity) ? formatNumber(result.quantity) : "N/A" : isNumber(result.ratio) ? formatRatio(result.ratio, result.asPercent) : "N/A",
        ok: false
      }
    ] : []
  };
}
function productRule(items, b) {
  const values = items.map((d) => d.quantity);
  const entity = b.wholeEntity != null ? b.wholeEntity : items.find((d) => d.entity != null && d.entity != "");
  const convertedEntity = entity != null ? toEntity(entity) : { entity: "", unit: void 0 };
  return {
    kind: "cont",
    agent: normalizeToAgent(b.wholeAgent),
    quantity: areNumbers(values) ? values.reduce((out, d) => out *= d, 1) : wrapToQuantity(items.map((d, i) => `y${i + 1}.quantity`).join(" * "), Object.fromEntries(items.map((d, i) => [`y${i + 1}`, d]))),
    entity: convertedEntity.entity,
    unit: convertedEntity.unit
  };
}
function inferProductRule(items, b) {
  const result = productRule(items, b);
  const values = items.map((d) => d.quantity);
  return {
    name: productRule.name,
    inputParameters: extractKinds(...items, b),
    question: containerQuestion(result),
    result,
    options: areNumbers(values) ? [
      { tex: values.map((d) => formatNumber(d)).join(" * "), result: formatNumber(values.reduce((out, d) => out *= d, 1)), ok: true },
      { tex: values.map((d) => formatNumber(d)).join(" + "), result: formatNumber(values.reduce((out, d) => out += d, 0)), ok: false }
    ] : []
  };
}
function gcdRule(items, b) {
  const values = items.map((d) => d.quantity);
  return {
    kind: "cont",
    agent: [b.agent],
    quantity: areNumbers(values) ? gcdCalc(values) : wrapToQuantity(`gcd(${items.map((d, i) => `y${i + 1}.quantity`).join(",")})`, Object.fromEntries(items.map((d, i) => [`y${i + 1}`, d]))),
    entity: b.entity,
    unit: b.unit
  };
}
function inferGcdRule(items, b) {
  const result = gcdRule(items, b);
  const values = items.map((d) => d.quantity);
  return {
    name: gcdRule.name,
    inputParameters: extractKinds(b),
    question: containerQuestion(result),
    result,
    options: areNumbers(values) && isNumber(result.quantity) ? [
      { tex: gcdFromPrimeFactors(primeFactorization(values)).join(" * "), result: formatNumber(result.quantity), ok: true }
      //{ tex: lcdFromPrimeFactors(factors).join(" * "), result: formatNumber(result.quantity), ok: false },
    ] : []
  };
}
function lcdRule(items, b) {
  const values = items.map((d) => d.quantity);
  return {
    kind: "cont",
    agent: [b.agent],
    quantity: areNumbers(values) ? lcdCalc(values) : wrapToQuantity(`lcd(${items.map((d, i) => `y${i + 1}.quantity`).join(",")})`, Object.fromEntries(items.map((d, i) => [`y${i + 1}`, d]))),
    entity: b.entity,
    unit: b.unit
  };
}
function inferLcdRule(items, b) {
  const result = lcdRule(items, b);
  const values = items.map((d) => d.quantity);
  return {
    name: lcdRule.name,
    inputParameters: extractKinds(...items, b),
    question: containerQuestion(result),
    result,
    options: areNumbers(values) && isNumber(result.quantity) ? [
      { tex: lcdFromPrimeFactors(primeFactorization(values)).join(" * "), result: formatNumber(result.quantity), ok: true }
      //{ tex: gcdFromPrimeFactors(factors).join(" * "), result: formatNumber(result.quantity), ok: false },
    ] : []
  };
}
function tupleRule(items, last2) {
  const result = { kind: "tuple", agent: last2.agent, items };
  return {
    name: "tupleRule",
    inputParameters: extractKinds(...items),
    question: `Seskup v\xEDce objekt\u016F do jednoho slo\u017Een\xE9ho objektu.`,
    result,
    options: []
  };
}
function splitDecimalAndFractionPartsRule(value) {
  const decimal = Math.floor(value);
  const fraction = value - decimal;
  return [decimal, fraction];
}
function inferSplitDecimalAndFractionPartsRule(a, b) {
  const quantity = isNumber(a.quantity) ? b.kind === "number-decimal-part" ? splitDecimalAndFractionPartsRule(a.quantity)[0] : splitDecimalAndFractionPartsRule(a.quantity)[1] : b.kind === "number-decimal-part" ? wrapToQuantity(`floor(${a.quantity})`, { a }) : wrapToQuantity(`(${a.quantity}) - floor(${a.quantity})`, { a });
  const result = {
    ...a,
    agent: normalizeToAgent(b?.agent ?? a.agent),
    quantity
  };
  return {
    name: "splitDecimalAndFractionPartsRule",
    inputParameters: extractKinds(a),
    question: `Rozd\u011Bl \u010D\xEDslo na celo\u010D\xEDselnou a desetinnou \u010D\xE1st. Vra\u0165 ${b.kind === "number-decimal-part" ? "celo\u010D\xEDselnou" : "desetinnou"} \u010D\xE1st.`,
    result,
    options: []
  };
}
function toSequenceRule(items) {
  const values = items.map((d) => d.quantity);
  if (!areNumbers(values)) {
    throw "sequenceRule does not support non quantity type";
  }
  if (new Set(items.map((d) => d.entity)).size > 1) {
    throw `Mismatch entity ${items.map((d) => d.entity).join()}`;
  }
  const type = sequencer(values);
  return { kind: "sequence", type, entity: items[0].entity };
}
function inferToSequenceRule(items) {
  const result = toSequenceRule(items);
  return {
    name: toSequenceRule.name,
    inputParameters: extractKinds(...items),
    question: `Hledej vzor opakov\xE1n\xED. Jak\xFD je vztah mezi sousedn\xEDmi \u010Dleny?`,
    result,
    options: sequenceOptions(result.type)
  };
}
function toCompareRule(a, b) {
  const aEntity = a.kind === "rate" ? a.entity : a.kind === "quota" ? a.entityQuota : { entity: a.entity, unit: a.unit };
  const bEntity = b.kind === "rate" ? b.entity : b.kind === "quota" ? b.entityQuota : { entity: b.entity, unit: b.unit };
  if (aEntity.entity != bEntity.entity) {
    throw `Mismatch entity ${aEntity.entity}, ${bEntity.entity}`;
  }
  const aAgent = a.kind === "delta" ? [a.agent.name] : a.agent;
  const bAgent = b.kind === "delta" ? [b.agent.name] : b.agent;
  return {
    kind: "comp",
    agentB: complementSingleAgent(normalizeToAgent(bAgent), [aAgent]),
    agentA: complementSingleAgent(normalizeToAgent(aAgent), [bAgent]),
    quantity: isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity - b.quantity : wrapToQuantity(`a.quantity - b.quantity`, { a, b }),
    ...aEntity
  };
}
function inferToCompareRule(a, b) {
  const result = toCompareRule(a, b);
  return {
    name: toCompareRule.name,
    inputParameters: extractKinds(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}. O kolik?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) ? [
      { tex: `${formatNumber(a.quantity)} - ${formatNumber(b.quantity)}`, result: formatNumber(a.quantity - b.quantity), ok: true },
      { tex: `${formatNumber(b.quantity)} - ${formatNumber(a.quantity)}`, result: formatNumber(b.quantity - a.quantity), ok: false }
    ] : []
  };
}
function toDeltaRule(a, b, last2) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  return {
    kind: "delta",
    agent: { name: last2.agent?.name ?? singleAgent(b.agent), nameBefore: singleAgent(a.agent), nameAfter: singleAgent(b.agent) },
    quantity: isNumber(a.quantity) && isNumber(b.quantity) ? b.quantity - a.quantity : wrapToQuantity(`b.quantity - a.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function inferToDeltaRule(a, b, last2) {
  const result = toDeltaRule(a, b, last2);
  return {
    name: toDeltaRule.name,
    inputParameters: extractKinds(a, b, last2),
    question: `Zm\u011Bna stavu ${a.agent} => ${b.agent}. O kolik?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) ? [
      { tex: `${formatNumber(a.quantity)} - ${formatNumber(b.quantity)}`, result: formatNumber(a.quantity - b.quantity), ok: false },
      { tex: `${formatNumber(b.quantity)} - ${formatNumber(a.quantity)}`, result: formatNumber(b.quantity - a.quantity), ok: true }
    ] : []
  };
}
function convertCompareToDeltaEx(a, b) {
  const { name, nameBefore, nameAfter } = b.agent;
  return { kind: "delta", agent: { name, nameBefore: nameBefore ?? a.agentA, nameAfter: nameAfter ?? a.agentB }, quantity: a.quantity, entity: a.entity, unit: a.unit };
}
function inferConvertCompareToDeltaRule(a, b) {
  const result = convertCompareToDeltaEx(a, b);
  return {
    name: toDeltaRule.name,
    inputParameters: extractKinds(a, b),
    question: `Vypo\u010Dti zm\u011Bnu stavu ${a.agentA} => ${a.agentB}. O kolik?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) ? [] : []
  };
}
function convertDeltaToCompareEx(a, b) {
  const { agentA, agentB, entity, unit } = b;
  return { kind: "comp", agentA, agentB, quantity: a.quantity, entity, unit };
}
function inferConvertDeltaToCompareRule(a, b) {
  const result = convertDeltaToCompareEx(a, b);
  return {
    name: toDeltaRule.name,
    inputParameters: extractKinds(a, b),
    question: `Porovnej ${b.agentA} => ${b.agentB}. O kolik?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) ? [] : []
  };
}
function pythagorasRule(a, b, last2) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  if (a.unit != b.unit) {
    throw `Mismatch unit ${a.unit}, ${b.unit}`;
  }
  const temp = {
    kind: "cont",
    entity: a.entity,
    unit: a.unit
  };
  if (equalAgent(a.agent, last2.longest) || equalAgent(b.agent, last2.longest)) {
    const longest = equalAgent(a.agent, last2.longest) ? a : b;
    const otherSite = equalAgent(a.agent, last2.longest) ? b : a;
    return {
      ...temp,
      quantity: isNumber(longest.quantity) && isNumber(otherSite.quantity) ? Math.sqrt(Math.pow(longest.quantity, 2) - Math.pow(otherSite.quantity, 2)) : wrapToQuantity(`sqrt(longest.quantity^2 - otherSite.quantity^2)`, { longest, otherSite }),
      agent: equalAgent(last2.sites[1], otherSite.agent) ? [last2.sites[0]] : [last2.sites[1]]
    };
  } else {
    return {
      ...temp,
      quantity: isNumber(a.quantity) && isNumber(b.quantity) ? Math.sqrt(Math.pow(a.quantity, 2) + Math.pow(b.quantity, 2)) : wrapToQuantity(`sqrt (a.quantity^2 + b.quantity^2)`, { a, b }),
      agent: [last2.longest]
    };
  }
}
function inferPythagorasRule(a, b, last2) {
  const result = pythagorasRule(a, b, last2);
  const longest = equalAgent(a.agent, last2.longest) ? a : b;
  const otherSite = equalAgent(a.agent, last2.longest) ? b : a;
  return {
    name: pythagorasRule.name,
    inputParameters: extractKinds(a, b, last2),
    question: `Vypo\u010D\xEDtej stranu ${result.agent} dle Pythagorovi v\u011Bty?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(longest.quantity) && isNumber(otherSite.quantity) && isNumber(result.quantity) ? [
      { tex: `\\sqrt{${formatNumber(longest.quantity)}^2 - ${formatNumber(otherSite.quantity)}^2}`, result: formatNumber(result.quantity), ok: equalAgent(a.agent, last2.longest) || equalAgent(b.agent, last2.longest) },
      { tex: `\\sqrt{${formatNumber(a.quantity)}^2 + ${formatNumber(b.quantity)}^2}`, result: formatNumber(result.quantity), ok: !(equalAgent(a.agent, last2.longest) || equalAgent(b.agent, last2.longest)) }
    ] : []
  };
}
function alligationRule(items, last2) {
  const [a, b, c] = items;
  const aEntity = a.kind === "rate" ? a.entity : { entity: a.entity, unit: a.unit };
  const bEntity = b.kind === "rate" ? b.entity : { entity: b.entity, unit: b.unit };
  const cEntity = c.kind === "rate" ? c.entity : { entity: c.entity, unit: c.unit };
  if (aEntity.entity != bEntity.entity || bEntity.entity != cEntity.entity) {
    throw `Mismatch entity ${aEntity.entity}, ${bEntity.entity}, ${cEntity.entity}`;
  }
  if (aEntity.unit != bEntity.unit || bEntity.unit != cEntity.unit) {
    throw `Mismatch unit ${aEntity.unit}, ${bEntity.unit}, ${cEntity.unit}`;
  }
  const nums = [a, b, c];
  if (!areNumbers(nums.map((d) => d.quantity))) {
    throw `AlligationRule does not support non quantitive numbers.`;
  }
  nums.sort((x, y) => x.quantity - y.quantity);
  const small = nums[0].quantity;
  const middle = nums[1].quantity;
  const large = nums[2].quantity;
  return {
    kind: "ratios",
    whole: last2.agent,
    ...aEntity,
    ratios: [Math.abs(small - middle), Math.abs(large - middle)],
    parts: [singleAgent(nums[0].agent), singleAgent(nums[2].agent)]
  };
}
function inferAlligationRule(items, last2) {
  const result = alligationRule(items, last2);
  const [min2, avarage, max2] = items.map((d) => d.quantity).sort((f, s) => f - s);
  return {
    name: alligationRule.name,
    inputParameters: extractKinds(...items, last2),
    question: `Vypo\u010D\xEDtej ${result.whole} mezi ${result.parts.join(" a ")} vyv\xE1\u017Een\xEDm v\u016F\u010Di pr\u016Fm\u011Bru?`,
    result,
    options: areNumbers(result.ratios) ? [] : []
  };
}
function triangleAngleRule(a, b, last2) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  if (a.unit != b.unit) {
    throw `Mismatch unit ${a.unit}, ${b.unit}`;
  }
  return {
    kind: "cont",
    entity: a.entity,
    unit: a.unit,
    quantity: isNumber(a.quantity) && isNumber(b.quantity) ? 180 - (a.quantity + b.quantity) : wrapToQuantity(`180 - (a.quantity + b.quantity)`, { a, b }),
    agent: normalizeToAgent(last2.agent)
  };
}
function inferTriangleAngleRule(a, b, last2) {
  const result = triangleAngleRule(a, b, last2);
  return {
    name: triangleAngleRule.name,
    inputParameters: extractKinds(a, b, last2),
    question: `Vypo\u010D\xEDtej ${result.agent} dle pravidla sou\u010Dtu vnit\u0159n\xEDch \xFAhl\u016F v troj\xFAheln\xEDku?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `180 - (${formatNumber(a.quantity)} + ${formatNumber(b.quantity)})`, result: formatNumber(result.quantity), ok: true }
    ] : []
  };
}
function convertPercentRule(a) {
  return {
    ...a,
    asPercent: !!!a.asPercent
  };
}
function inferConvertPercentRule(a) {
  const result = convertPercentRule(a);
  return {
    name: convertPercentRule.name,
    inputParameters: extractKinds(a),
    question: a.asPercent ? `P\u0159eve\u010F procenta na n\xE1sobek` : `P\u0159eve\u010F n\xE1sobek na procenta`,
    result,
    options: isNumber(a.ratio) && isNumber(result.ratio) ? [
      { tex: `${formatRatio(a.ratio, a.asPercent)} / 100`, result: formatRatio(result.ratio, result.asPercent), ok: a.asPercent },
      { tex: `${formatRatio(a.ratio, a.asPercent)} * 100`, result: formatRatio(result.ratio, result.asPercent), ok: !a.asPercent }
    ] : []
  };
}
function toRatioCompareRule(a, b, ctor2) {
  if (equalAgent(b.agent, a.agent) && b.entity != a.entity && a.kind === "cont" && b.kind === "cont") {
    b = toGenerAgent(b);
    a = toGenerAgent(a);
  }
  if (!isSameEntity(a.entity, b.entity)) {
    throw `Mismatch entity ${JSON.stringify(b.entity)}, ${JSON.stringify(a.entity)}`;
  }
  const [bAgent, aAgent] = arrayDiffs(b.agent, a.agent);
  return {
    kind: "comp-ratio",
    agentB: singleAgent(bAgent),
    agentA: singleAgent(aAgent),
    ratio: isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity / b.quantity : wrapToRatio(`a.quantity / b.quantity`, { a, b }),
    ...ctor2.asPercent && { asPercent: true }
  };
}
function inferToRatioCompareRule(a, b, ctor2) {
  const result = toRatioCompareRule(a, b, ctor2);
  if (isNumber(result.ratio) && isNumber(a.quantity) && isNumber(b.quantity)) {
    const between = result.ratio > 1 / 2 && result.ratio < 2;
    return {
      name: toRatioCompareRule.name,
      inputParameters: extractKinds(a, b, ctor2),
      question: `Porovnej ${result.agentA} a ${result.agentB}.${between ? `O kolik z ${result.agentB}?` : `Kolikr\xE1t ${result.ratio < 1 ? "men\u0161\xED" : "v\u011Bt\u0161\xED"}?`}`,
      result,
      options: between ? [
        { tex: `(${formatNumber(a.quantity)} - ${formatNumber(b.quantity)}) / ${formatNumber(b.quantity)}`, result: formatRatio((a.quantity - b.quantity) / b.quantity), ok: result.ratio > 1 },
        { tex: `(${formatNumber(b.quantity)} - ${formatNumber(a.quantity)}) / ${formatNumber(b.quantity)}`, result: formatRatio((b.quantity - a.quantity) / b.quantity), ok: result.ratio <= 1 }
      ] : [
        { tex: `${formatNumber(a.quantity)} / ${formatNumber(b.quantity)}`, result: formatRatio(a.quantity / b.quantity), ok: result.ratio >= 1 },
        { tex: `${formatNumber(b.quantity)} / ${formatNumber(a.quantity)}`, result: formatRatio(b.quantity / a.quantity), ok: result.ratio < 1 }
      ]
    };
  } else {
    return resultAsQuestion(result, { name: toRatioCompareRule.name, inputParameters: extractKinds(a, b, ctor2) });
  }
}
function compareToRateRule(a, b, last2) {
  return {
    kind: "rate",
    agent: last2?.agent ?? [a.agentA],
    quantity: isNumber(a.quantity) && isNumber(b.quantity) ? abs(a.quantity) / abs(b.quantity) : wrapToQuantity(`abs(a.quantity) / abs(b.quantity)`, { a, b }),
    entity: { entity: a.entity, unit: a.unit },
    entityBase: { entity: b.entity, unit: b.unit },
    baseQuantity: 1
  };
}
function inferCompareToRateRule(a, b, last2) {
  const result = compareToRateRule(a, b, last2);
  return {
    name: compareToRateRule.name,
    inputParameters: extractKinds(a, b),
    question: `Rozd\u011Bl ${formatEntity({ entity: a.entity })} rovnom\u011Brn\u011B na ${formatEntity({ entity: b.entity })}`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(abs(a.quantity))} / ${formatNumber(abs(b.quantity))}`, result: formatNumber(result.quantity), ok: true },
      { tex: `${formatNumber(abs(b.quantity))} / ${formatNumber(abs(a.quantity))}`, result: formatNumber(abs(b.quantity) / abs(a.quantity)), ok: false }
    ] : []
  };
}
function toCompareDiffRule(a, b, c) {
  if (a.entity !== b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  return {
    kind: "comp-diff",
    minuend: a.agent,
    subtrahend: b.agent,
    difference: c.difference,
    quantity: isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity - b.quantity : wrapToQuantity(`a.quantity - b.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function inferToCompareDiffRule(a, b, c) {
  const result = toCompareDiffRule(a, b, c);
  return {
    name: toCompareDiffRule.name,
    inputParameters: extractKinds(a, b),
    question: `${computeQuestion(result.quantity)} rozd\xEDl mezi ${a.quantity} a ${b.quantity}`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} - ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: true },
      { tex: `${formatNumber(b.quantity)} - ${formatNumber(a.quantity)}`, result: formatNumber(b.quantity - a.quantity), ok: false }
    ] : []
  };
}
function toSlideRule(a, b, last2) {
  if (a.entity !== b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  if (a.unit !== b.unit) {
    throw `Mismatch unit ${a.unit}, ${b.unit}`;
  }
  return {
    kind: "cont",
    agent: normalizeToAgent(last2.agent ?? a.agent),
    quantity: last2.kind === "slide-invert" ? isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity - b.quantity : wrapToQuantity(`a.quantity - b.quantity`, { a, b }) : isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity + b.quantity : wrapToQuantity(`a.quantity + b.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function infetToSlideRule(a, b, last2) {
  const result = toSlideRule(a, b, last2);
  return {
    name: toSlideRule.name,
    inputParameters: extractKinds(a, b, last2),
    question: `${containerQuestion(result)}`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} ${last2.kind === "slide-invert" ? "-" : "+"} ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: true },
      { tex: `${formatNumber(b.quantity)} - ${formatNumber(a.quantity)}`, result: formatNumber(b.quantity - a.quantity), ok: false }
    ] : []
  };
}
function toDifferenceRule(a, b, diff) {
  if (a.entity !== b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  if (a.unit !== b.unit) {
    throw `Mismatch unit ${a.unit}, ${b.unit}`;
  }
  return {
    kind: "cont",
    agent: [diff.differenceAgent],
    quantity: isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity - b.quantity : wrapToQuantity(`a.quantity - b.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function inferToDifferenceRule(a, b, diff) {
  const result = toDifferenceRule(a, b, diff);
  return {
    name: toDifferenceRule.name,
    inputParameters: extractKinds(a, b, diff),
    question: `${computeQuestion(result.quantity)} rozd\xEDl mezi ${a.agent} a ${b.agent}`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} - ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: true },
      { tex: `${formatNumber(b.quantity)} - ${formatNumber(a.quantity)}`, result: formatNumber(b.quantity - a.quantity), ok: false }
    ] : []
  };
}
function toDifferenceAsRatioRule(a, b, diff) {
  const aBase = a.kind === "comp-ratio" ? a.agentB : a.whole;
  const bBase = b.kind === "comp-ratio" ? b.agentB : b.whole;
  if (aBase !== bBase) {
    throw `Mismatch base agents ${aBase}, ${bBase}`;
  }
  return {
    kind: "ratio",
    whole: aBase,
    part: diff.differenceAgent,
    ratio: isNumber(a.ratio) && isNumber(b.ratio) ? a.ratio - b.ratio : wrapToRatio(`a.ratio - b.ratio`, { a, b }),
    asPercent: a.asPercent
  };
}
function inferToDifferenceAsRatioRule(a, b, diff) {
  const result = toDifferenceAsRatioRule(a, b, diff);
  const aPart = a.kind === "comp-ratio" ? a.agentA : a.part;
  const bPart = b.kind === "comp-ratio" ? b.agentA : b.part;
  return {
    name: toDifferenceAsRatioRule.name,
    inputParameters: extractKinds(a, b, diff),
    question: `${computeQuestion(result.ratio)} rozd\xEDl mezi ${aPart} a ${bPart}`,
    result,
    options: isNumber(a.ratio) && isNumber(b.ratio) && isNumber(result.ratio) ? [
      { tex: `${formatRatio(a.ratio, a.asPercent)} - ${formatRatio(b.ratio, b.asPercent)}`, result: formatRatio(result.ratio, result.asPercent), ok: true },
      { tex: `${formatRatio(b.ratio, b.asPercent)} - ${formatRatio(a.ratio, a.asPercent)}`, result: formatRatio(result.ratio, result.asPercent), ok: false }
    ] : []
  };
}
function transitiveRatioRule(a, b) {
  if (!(a.whole === b.part || b.whole === a.part)) {
    throw `Mismatch agents ${a.whole} -> ${b.part} or  ${b.whole} -> ${a.part}`;
  }
  const firstWhole = a.whole === b.part;
  return {
    kind: "ratio",
    whole: firstWhole ? b.whole : a.whole,
    part: firstWhole ? a.part : b.part,
    ratio: isNumber(a.ratio) && isNumber(b.ratio) ? a.ratio * b.ratio : wrapToRatio(`a.ratio * b.ratio`, { a, b })
  };
}
function inferTransitiveRatioRule(a, b) {
  const result = transitiveRatioRule(a, b);
  return {
    name: transitiveRatioRule.name,
    inputParameters: extractKinds(a, b),
    question: `${computeQuestion(result.ratio)} ${result.part} z ${result.whole}`,
    result,
    options: isNumber(a.ratio) && isNumber(b.ratio) && isNumber(result.ratio) ? [
      { tex: `${formatRatio(a.ratio)} * ${formatRatio(b.ratio)}`, result: formatRatio(result.ratio), ok: true },
      { tex: `${formatRatio(b.ratio)} / ${formatRatio(a.ratio)}`, result: formatRatio(b.ratio / a.ratio), ok: false }
    ] : []
  };
}
function toRateRule(a, b, rate2) {
  if (!equalAgent(a.agent, b.agent)) {
    throw `Mismatch angent ${a.agent}, ${b.agent}`;
  }
  const baseQuantity = rate2?.baseQuantity ?? 1;
  const entity = a.kind === "rate" ? a.entity : toEntity(a);
  return {
    kind: "rate",
    agent: rate2.agent ?? a.agent,
    quantity: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(baseQuantity) ? baseQuantity === 1 ? a.quantity / b.quantity * baseQuantity : a.quantity / b.quantity * baseQuantity : isNumber(baseQuantity) && baseQuantity === 1 ? wrapToQuantity(`a.quantity / b.quantity`, { a, b }) : wrapToQuantity(`a.quantity / b.quantity * rate.baseQuantity`, { a, b, rate: rate2 }),
    entity,
    entityBase: {
      entity: b.kind === "quota" ? b.entityQuota.entity : b.kind === "rate" ? b.entity.entity : b.entity,
      unit: b.kind === "quota" ? b.entityQuota.unit : b.kind === "rate" ? b.entity.unit : b.unit
    },
    baseQuantity: rate2?.baseQuantity ?? 1
  };
}
function inferToRateRule(a, b, rate2) {
  const result = toRateRule(a, b, rate2);
  if (isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.baseQuantity) && isNumber(result.quantity)) {
    return {
      name: toRateRule.name,
      inputParameters: extractKinds(a, b, rate2),
      question: `Rozd\u011Bl ${formatNumber(a.quantity)} ${formatEntity(a.kind === "rate" ? a.entity : toEntity(a))} rovnom\u011Brn\u011B ${formatNumber(b.quantity)} kr\xE1t${result.baseQuantity !== 1 ? ` po ${formatNumber(result.baseQuantity)} ${formatEntity(b.kind === "cont" ? toEntity(b) : b.kind === "rate" ? b.entity : b.entityQuota)}` : ""}`,
      result,
      options: [
        { tex: `${formatNumber(a.quantity)} / ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: rate2.baseQuantity === 1 },
        { tex: `${formatNumber(a.quantity)} / ${formatNumber(b.quantity)} * ${formatNumber(result.baseQuantity)}`, result: formatNumber(result.quantity), ok: rate2.baseQuantity !== 1 },
        { tex: `${formatNumber(b.quantity)} / ${formatNumber(a.quantity)}`, result: formatNumber(b.quantity / a.quantity), ok: false }
      ]
    };
  } else {
    return resultAsQuestion(result, { name: toRateRule.name, inputParameters: extractKinds(a, b, rate2) });
  }
}
function solveEquationRule(a, b, last2) {
  return {
    kind: "cont",
    agent: [last2.agent],
    quantity: last2.kind === "quadratic-equation" ? helpers.solveQuadraticEquation(a.quantity, b.quantity, last2.variable)[1] : helpers.solveLinearEquation(a.quantity, b.quantity, last2.variable),
    ...last2.entity
  };
}
function inferSolveEquationRule(a, b, last2) {
  const result = solveEquationRule(a, b, last2);
  return {
    name: solveEquationRule.name,
    inputParameters: extractKinds(a, b, last2),
    question: `Vy\u0159e\u0161 rovnici ${a.agent} = ${b.agent} pro nezn\xE1mou ${last2.variable}.`,
    result,
    options: []
  };
}
function toRatiosRule(parts, last2) {
  const ratios2 = parts.map((d) => d.quantity);
  const agents = parts.map((d) => d.agent);
  return {
    kind: "ratios",
    parts: agents.map((d, i) => complementSingleAgent(d, agents)),
    ratios: last2.useBase ? ratiosToBaseForm(ratios2) : ratios2,
    whole: last2.whole
  };
}
function inferToRatiosRule(parts, last2) {
  const result = toRatiosRule(parts, last2);
  return {
    name: toRatiosRule.name,
    inputParameters: extractKinds(...parts, last2),
    question: `Vyj\xE1d\u0159i pom\u011Brem mezi ${result.parts.join(":")}?`,
    result,
    options: areNumbers(result.ratios) ? [] : []
  };
}
function transitiveRateRule(a, b, newAgent) {
  if (isSameEntity(a.entity, b.entityBase)) {
    return {
      kind: "rate",
      agent: newAgent,
      quantity: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(b.baseQuantity) ? a.quantity * (b.quantity / b.baseQuantity) : wrapToQuantity(`a.quantity * (b.quantity/b.baseQuantity)`, { a, b }),
      entity: b.entity,
      entityBase: a.entityBase,
      baseQuantity: a.baseQuantity
    };
  } else if (isSameEntity(b.entity, a.entityBase)) {
    return {
      kind: "rate",
      agent: newAgent,
      quantity: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(b.baseQuantity) ? a.quantity * (b.quantity / b.baseQuantity) : wrapToQuantity(`a.quantity * (b.quantity/b.baseQuantity)`, { a, b }),
      entity: b.entity,
      entityBase: a.entityBase,
      baseQuantity: a.baseQuantity
    };
  } else if (isSameEntity(b.entity, a.entity)) {
    return {
      kind: "rate",
      agent: newAgent ?? a.agent ?? b.agent,
      quantity: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(b.baseQuantity) ? a.quantity / b.quantity * b.baseQuantity : wrapToQuantity(`(a.quantity / b.quantity) * b.baseQuantity`, { a, b }),
      entity: b.entityBase,
      entityBase: a.entityBase,
      baseQuantity: a.baseQuantity
    };
  } else {
    throw `transitive rate uncompatible entities ${formatEntity(a.entity)} per ${formatEntity(a.entityBase)} to  ${formatEntity(b.entity)} per ${formatEntity(b.entityBase)}`;
  }
}
function inferTrasitiveRateRule(a, b, last2) {
  const result = transitiveRateRule(a, b, last2.agent);
  return {
    name: transitiveRateRule.name,
    inputParameters: extractKinds(a, b),
    question: `Vypo\u010Dti ${last2.agent} ${formatEntity(result.entity)} per ${formatEntity(result.entityBase)}?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) && isNumber(b.baseQuantity) ? [
      { tex: `${formatNumber(a.quantity)} * ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: isSameEntity(a.entity, b.entityBase) },
      { tex: `${formatNumber(a.quantity)} / ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: false },
      { tex: `${formatNumber(a.quantity)} / ${formatNumber(b.quantity)} * ${formatNumber(b.baseQuantity)}`, result: formatNumber(result.quantity), ok: isSameEntity(b.entity, a.entity) }
    ] : []
  };
}
function createContextToQuantityRule(quantities, variables) {
  const context = quantities.reduce((out, d, i) => {
    out[variables[i]] = d;
    return out;
  }, {});
  return context;
}
function evalToQuantityRule(a, b) {
  const quantities = a.map((d) => d.quantity);
  const variables = extractDistinctWords(b.expression);
  const context = createContextToQuantityRule(quantities, variables);
  return {
    ...b.predicate,
    quantity: areNumbers(quantities) ? helpers.evalExpression(b.expression, context) : wrapToQuantity(`${b.expression}`, variables.reduce((out, d, i) => {
      out[d] = a[i];
      return out;
    }, {}))
  };
}
var preservedWords = ["sqrt", "closeTo"];
function extractDistinctWords(str) {
  const matches = str.match(/[a-zA-Z]+/g) || [];
  return [...new Set(matches)].filter((d) => !preservedWords.includes(d));
}
function inferEvalToQuantityRule(a, b) {
  const result = evalToQuantityRule(a, b);
  return {
    name: evalToQuantityRule.name,
    inputParameters: extractKinds(...a, b),
    question: `Vypo\u010Dti v\xFDraz ${b.expression}?`,
    result,
    options: isNumber(result.quantity) ? [
      { tex: replaceSqrt(helpers.substituteContext(b.expression, createContextToQuantityRule(a.map((d) => d.quantity), extractDistinctWords(b.expression))).toString()), result: formatNumber(result.quantity), ok: true },
      ...a.length > 1 ? [{ tex: replaceSqrt(helpers.substituteContext(b.expression, createContextToQuantityRule(a.map((d) => d.quantity).reverse(), extractDistinctWords(b.expression))).toString()), result: formatNumber(result.quantity), ok: false }] : []
    ] : []
  };
}
function simplifyExprRuleAsRatio(a, b) {
  if (isNumber(a.ratio)) {
    throw `simplifyExpr does not support quantity types`;
  }
  return {
    ...a,
    ratio: helpers.evalExpression(a.ratio, b.context)
  };
}
function simplifyExprRuleAsQuantity(a, b) {
  if (isNumber(a.quantity)) {
    throw `simplifyExpr does not support quantity types`;
  }
  return {
    ...a,
    quantity: helpers.evalExpression(a.quantity, b.context)
  };
}
function inferSimplifyExprRule(a, b) {
  const result = isQuantityPredicate(a) ? simplifyExprRuleAsQuantity(a, b) : simplifyExprRuleAsRatio(a, b);
  return {
    name: "simplifyExprRule",
    inputParameters: extractKinds(a, b),
    question: `Zjednodu\u0161 v\xFDraz dosazen\xEDm ${JSON.stringify(b.context)} ?`,
    result,
    options: []
  };
}
function evalQuotaRemainderExprRule(a, b) {
  if (!isNumber(a.restQuantity)) {
    throw `evalQuotaRemainderExprRule does not support quantity types`;
  }
  const matched = helpers.evalExpression(b.expression, a.restQuantity);
  return {
    kind: "eval-option",
    expression: b.expression,
    expressionNice: convertToExpression(b.expectedValue, b.compareTo === "closeTo" ? "equal" : b.compareTo, { ...b.expectedValueOptions, asPercent: false }),
    value: b.optionValue != null ? matched ? b.optionValue : null : matched
  };
}
function inferEvalQuotaRemainderExprRule(a, b) {
  const result = evalQuotaRemainderExprRule(a, b);
  return {
    name: evalQuotaRemainderExprRule.name,
    inputParameters: extractKinds(a, b),
    question: b.optionValue != null ? `Vyhodno\u0165 volbu [${b.optionValue}]?` : `Vyhodno\u0165 pravdivost ${b.expressionNice}?`,
    result,
    options: []
  };
}
function evalToOptionRule(a, b) {
  let valueToEval = a.quantity ?? a.ratio;
  if (isExpressionNode(valueToEval)) {
    valueToEval = helpers.evalNodeToNumber(valueToEval);
  }
  if (!isNumber(valueToEval) || isNaN(valueToEval)) {
    throw `evalToOptionRule does not support non quantity types. ${JSON.stringify(a)}`;
  }
  if (a.kind == "comp-ratio" && (b.expectedValueOptions.asRelative || valueToEval > 1 / 2 && valueToEval < 2)) {
    valueToEval = valueToEval > 1 ? valueToEval - 1 : 1 - valueToEval;
  }
  const matched = helpers.evalExpression(b.expression, valueToEval);
  return {
    kind: "eval-option",
    expression: b.expression,
    expressionNice: convertToExpression(b.expectedValue, b.compareTo === "closeTo" ? "equal" : b.compareTo, { ...b.expectedValueOptions, asPercent: false }),
    value: b.optionValue != null ? matched ? b.optionValue : null : matched
  };
}
function inferEvalToOptionRule(a, b) {
  const result = evalToOptionRule(a, b);
  return {
    name: evalToOptionRule.name,
    inputParameters: extractKinds(a, b),
    question: b.optionValue != null ? `Vyhodno\u0165 volbu [${b.optionValue}]?` : `Vyhodno\u0165 pravdivost ${b.expressionNice}?`,
    result,
    options: []
  };
}
function partToPartRule(a, partToPartRatio, nth) {
  const aEntity = a.kind == "quota" ? { entity: a.agent } : toEntity(a.entity);
  if (!(partToPartRatio.whole != null && matchAgent(partToPartRatio.whole, a) || partToPartRatio.parts.some((d) => matchAgent(d, a)))) {
    throw `Mismatch agent ${[a.agent, aEntity].join()} any of ${[partToPartRatio.whole].concat(partToPartRatio.parts).join()} (partToPartRule)`;
  }
  const sourcePartIndex = partToPartRatio.parts.findIndex((d) => matchAgent(d, a));
  const targetPartIndex = nth != null ? partToPartRatio.parts.findIndex((d) => d === nth.agent) : matchAgent(partToPartRatio[0], a) ? 0 : partToPartRatio.parts.length - 1;
  const matchedWhole = matchAgent(partToPartRatio.whole, a);
  const agent = (matchedWhole || nth != null) && targetPartIndex != -1 ? [partToPartRatio.parts[targetPartIndex]] : [partToPartRatio.whole];
  const quantity = matchedWhole ? areNumbers(partToPartRatio.ratios) && isNumber(a.quantity) ? a.quantity / partToPartRatio.ratios.reduce((out, d) => out += d, 0) * partToPartRatio.ratios[targetPartIndex] : wrapToQuantity(`a.quantity / (${partToPartRatio.ratios.map((d, i) => `b.ratios[${i}]`).join(" + ")}) * b.ratios[${targetPartIndex}]`, { a, b: partToPartRatio }) : areNumbers(partToPartRatio.ratios) && isNumber(a.quantity) ? a.quantity / partToPartRatio.ratios[sourcePartIndex] * (nth != null ? partToPartRatio.ratios[targetPartIndex] : partToPartRatio.ratios.reduce((out, d) => out += d, 0)) : nth != null ? wrapToQuantity(`a.quantity / b.ratios[${sourcePartIndex}] * b.ratios[${targetPartIndex}]`, { a, b: partToPartRatio }) : wrapToQuantity(`a.quantity / b.ratios[${sourcePartIndex}] * (${partToPartRatio.ratios.map((d, i) => `b.ratios[${i}]`).join(" + ")})`, { a, b: partToPartRatio });
  return a.kind === "quota" ? {
    kind: "cont",
    agent,
    quantity,
    entity: joinAgent(aEntity.entity)
  } : {
    ...a,
    agent,
    quantity
  };
}
function inferPartToPartRule(a, partToPartRatio, nth) {
  const result = partToPartRule(a, partToPartRatio, nth);
  const matchedWhole = matchAgent(partToPartRatio.whole, a);
  let sourcePartIndex = partToPartRatio.parts.findIndex((d) => matchAgent(d, a));
  const targetPartIndex = nth != null ? partToPartRatio.parts.findIndex((d) => d === nth.agent) : matchAgent(partToPartRatio[0], a) ? 0 : partToPartRatio.parts.length - 1;
  if (sourcePartIndex == -1) sourcePartIndex = 0;
  const partsSum = `(${partToPartRatio.ratios.join(" + ")})`;
  return {
    name: partToPartRule.name,
    inputParameters: extractKinds(a, partToPartRatio, nth),
    question: result.kind === "rate" ? `${computeQuestion(result.quantity)} ${result.agent}` : containerQuestion(result),
    result,
    options: areNumbers(partToPartRatio.ratios) && isNumber(a.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} / ${partsSum} * ${formatNumber(partToPartRatio.ratios[targetPartIndex])}`, result: formatNumber(result.quantity), ok: matchedWhole },
      { tex: `${formatNumber(a.quantity)} / ${formatNumber(partToPartRatio.ratios[sourcePartIndex])} * ${nth != null ? partToPartRatio.ratios[targetPartIndex] : partsSum}`, result: formatNumber(result.quantity), ok: !matchedWhole }
    ] : []
  };
}
function computeBalancedPartition(n, k, i) {
  if (i < 0 || i >= k) {
    throw new Error("Index out of range");
  }
  const q = Math.floor(n / k);
  const r = n % k;
  return i < r ? q + 1 : q;
}
function balancedPartitionRule(a, balanced, nth) {
  if (!isNumber(a.quantity)) {
    throw "balancedPartitionRule is not supported by non quantity types";
  }
  const index = nth?.agent != null ? balanced.parts.findIndex((d) => d === nth.agent) : balanced.parts.length - 1;
  if (index === -1) {
    throw `No part found ${nth?.agent ?? balanced.parts.length} - ${balanced.parts.join(",")}`;
  }
  const agent = balanced.parts[index];
  return {
    kind: "cont",
    agent: normalizeToAgent(balanced.entity != null ? a.agent : agent),
    entity: balanced.entity != null ? balanced.entity.entity : a.entity,
    unit: balanced.entity != null ? balanced.entity.unit : a.unit,
    quantity: computeBalancedPartition(a.quantity, balanced.parts.length, index)
  };
}
function inferBalancedPartitionRule(a, balanced, nth) {
  if (!isNumber(a.quantity)) {
    throw "balancedPartitionRule is not supported by non quantity types";
  }
  const result = balancedPartitionRule(a, balanced, nth);
  return {
    name: balancedPartitionRule.name,
    inputParameters: extractKinds(a, balanced, nth),
    question: containerQuestion(result),
    result,
    options: isNumber(a.quantity) && isNumber(result.quantity) ? [] : []
  };
}
function inferToScaleRule(target, factor, last2) {
  const inverse = last2.kind === "scale-invert";
  const quantity = isNumber(target.quantity) && isNumber(factor.quantity) ? inverse ? target.quantity * 1 / factor.quantity : target.quantity * factor.quantity : inverse ? wrapToQuantity("target.quantity * 1 / factor.quantity", { target, factor }) : wrapToQuantity("target.quantity * factor.quantity", { target, factor });
  const result = {
    ...target,
    agent: normalizeToAgent(last2.agent ?? target.agent),
    quantity
  };
  const moreOrLess = (quantity2) => inverse ? quantity2 <= 1 : quantity2 > 1;
  return {
    name: "scaleRule",
    inputParameters: extractKinds(target, factor, last2),
    question: isNumber(factor.quantity) ? `${moreOrLess(factor.quantity) ? "Zv\u011Bt\u0161i" : "Zmen\u0161i"} ${factor.quantity} kr\xE1t ${target.agent}.` : `${computeQuestion(result.quantity)}`,
    result,
    options: isNumber(target.quantity) && isNumber(factor.quantity) && isNumber(result.quantity) ? [
      {
        tex: inverse ? `${formatNumber(target.quantity)} / ${formatNumber(factor.quantity)}` : `${formatNumber(target.quantity)} * ${formatNumber(factor.quantity)}`,
        result: formatNumber(result.quantity),
        ok: true
      }
    ] : []
  };
}
function mapRationsByFactorRule(multi, quantity) {
  if (!areNumbers(multi.ratios)) {
    throw "ratios are not supported by non quantity types";
  }
  return { ...multi, ratios: multi.ratios.map((d) => d * quantity) };
}
function inferMapRatiosByFactorRule(multi, factor, inverse) {
  if (!areNumbers(multi.ratios) || !isNumber(factor.quantity)) {
    throw "ratios are not supported by non quantity types";
  }
  const quantity = inverse ? 1 / factor.quantity : factor.quantity;
  const result = mapRationsByFactorRule(multi, quantity);
  return {
    name: mapRationsByFactorRule.name,
    inputParameters: extractKinds(multi, factor),
    question: `${quantity > 1 ? "Rozn\xE1sob " : "Zkra\u0165 "} pom\u011Br \u010D\xEDslem ${quantity > 1 ? formatNumber(quantity) : formatNumber(1 / quantity)}`,
    result,
    options: []
  };
}
function nthPartFactorByRule(multi, factor, nthPart2) {
  if (!areNumbers(multi.ratios) || !isNumber(factor)) {
    throw "ratios are not supported by non quantity types";
  }
  if (factor < 1) {
    throw `Ratios can be only extended by positive quantity ${factor}.`;
  }
  const partIndex = multi.parts.indexOf(nthPart2.agent);
  const multiplePartByFactor = (arr) => arr.reduce((out, d, i) => {
    if (i === partIndex) {
      out.push(...[...Array(factor)].map((_) => d));
    } else out.push(d);
    return out;
  }, []);
  return {
    kind: "ratios",
    whole: multi.whole,
    parts: multiplePartByFactor(multi.parts),
    ratios: multiplePartByFactor(multi.ratios)
  };
}
function inferNthPartFactorByRule(multi, factor, nthPart2) {
  if (!areNumbers(multi.ratios) || !isNumber(factor.quantity)) {
    throw "ratios are not supported by non quantity types";
  }
  const result = nthPartFactorByRule(multi, factor.quantity, nthPart2);
  return {
    name: nthPartFactorByRule.name,
    inputParameters: extractKinds(multi, factor, nthPart2),
    question: `Roz\u0161\xED\u0159it pom\u011Br o ${nthPart2.agent} ${formatNumber(factor.quantity)} kr\xE1t ${formatEntity(factor.kind === "rate" ? factor.entity : factor)}`,
    result,
    options: []
  };
}
function nthPartScaleByRule(multi, factor, nthPart2) {
  if (!areNumbers(multi.ratios) || !isNumber(factor)) {
    throw "ratios are not supported by non quantity types";
  }
  if (factor < 1) {
    throw `Ratios can be only extended by positive quantity ${factor}.`;
  }
  const partIndex = multi.parts.indexOf(nthPart2.agent);
  const multiplePartByFactor = (arr) => arr.map((d, i) => i === partIndex ? d * factor : d);
  return {
    kind: "ratios",
    whole: multi.whole,
    parts: multi.parts,
    ratios: multiplePartByFactor(multi.ratios)
  };
}
function inferNthPartScaleByRule(multi, factor, nthPart2) {
  if (!areNumbers(multi.ratios) || !isNumber(factor.quantity)) {
    throw "ratios are not supported by non quantity types";
  }
  const result = nthPartScaleByRule(multi, factor.quantity, nthPart2);
  return {
    name: nthPartScaleByRule.name,
    inputParameters: extractKinds(multi, factor, nthPart2),
    question: `Roz\u0161\xED\u0159it pom\u011Br o ${nthPart2.agent} ${formatNumber(factor.quantity)} kr\xE1t ${formatEntity(factor.kind === "rate" ? factor.entity : factor)}`,
    result,
    options: []
  };
}
function matchAgent(d, a) {
  return Array.isArray(a.agent) ? a.agent.includes(d) : d == a.agent;
}
function partEqualRule(compare, total, nthPart2) {
  const isFirst = nthPart2 != null && equalAgent(compare.agentA, nthPart2);
  if (isNumber(compare.quantity) && (isFirst && compare.quantity > 0 || !isFirst && compare.quantity < 0)) {
    throw "PartEqualRule supports only computing smaller agent from comparison";
  }
  const agent = isFirst ? compare.agentA : compare.agentB;
  return {
    kind: "cont",
    agent: normalizeToAgent(agent),
    quantity: isNumber(compare.quantity) && isNumber(total.quantity) ? (total.quantity - abs(compare.quantity)) / 2 : wrapToQuantity(`(b.quantity - abs(diff.quantity))/2`, { diff: compare, b: total }),
    entity: total.entity
  };
}
function inferPartEqualRule(diff, b, nthPart2) {
  const result = partEqualRule(diff, b, nthPart2);
  return {
    name: partEqualRule.name,
    inputParameters: extractKinds(diff, b),
    question: `${computeQuestion(result.quantity)} ${result.agent}${formatEntity(toEntity(result.entity))}?`,
    result,
    options: isNumber(b.quantity) && isNumber(diff.quantity) && isNumber(result.quantity) ? [
      { tex: `(${formatNumber(b.quantity)} - ${formatNumber(diff.quantity)}) / 2`, result: formatNumber(result.quantity), ok: true },
      { tex: `(${formatNumber(b.quantity)} - ${formatNumber(abs(diff.quantity))}) / 2 + ${formatNumber(abs(diff.quantity))})`, result: formatNumber(result.quantity), ok: false }
    ] : []
  };
}
function nthTermRule(a, b) {
  if (!isNumber(a.quantity)) {
    throw "nthTermRule are not supported by non quantity types";
  }
  const [first, second] = b.type.sequence;
  return {
    kind: "cont",
    agent: a.agent,
    entity: b.entity,
    quantity: b.type.kind === "arithmetic" ? first + (a.quantity - 1) * b.type.commonDifference : b.type.kind === "quadratic" ? nthQuadraticElementFromDifference(first, second, b.type.secondDifference, a.quantity) : b.type.kind === "geometric" ? first * Math.pow(b.type.commonRatio, a.quantity - 1) : NaN
  };
}
function nthTermExpressionRule(a, b) {
  if (!isNumber(a.quantity)) {
    throw "nthTermExpressionRule are not supported by non quantity types";
  }
  return evalToQuantityRule([a], {
    predicate: {
      kind: "cont",
      agent: a.agent,
      entity: b.entity
    },
    expression: b.nthTerm
  });
}
function inferNthTermRule(a, b) {
  const result = b.kind === "pattern" ? nthTermExpressionRule(a, b) : nthTermRule(a, b);
  return {
    name: nthTermRule.name,
    inputParameters: extractKinds(a, b),
    question: `Vypo\u010Dti ${result.entity}?`,
    result,
    options: isNumber(a.quantity) && isNumber(result.quantity) && b.kind === "pattern" ? [
      { tex: b.nthTermDescription ?? b.nthTerm, result: formatNumber(result.quantity), ok: true }
    ] : []
  };
}
function nthPositionRule(a, b, newEntity = "nth") {
  if (!isNumber(a.quantity)) {
    throw "nthTermRule are not supported by non quantity types";
  }
  const { kind, sequence } = b.type;
  const [first, second] = sequence;
  return {
    kind: "cont",
    agent: a.agent,
    entity: newEntity,
    quantity: kind === "arithmetic" ? Math.round((a.quantity - first) / b.type.commonDifference) + 1 : kind === "quadratic" ? findPositionInQuadraticSequence(a.quantity, first, second, b.type.secondDifference) : kind === "geometric" ? Math.round(Math.log(a.quantity / first) / Math.log(b.type.commonRatio)) + 1 : NaN
  };
}
function nthPositionExpressionRuleEx(a, b, newEntity = "nth") {
  if (!isNumber(a.quantity)) {
    throw "nthPositionExpressionRuleEx are not supported by non quantity types";
  }
  return evalToQuantityRule([a], {
    predicate: {
      kind: "cont",
      agent: a.agent,
      entity: newEntity
    },
    expression: b.nthPosition
  });
}
function inferNthPositionRule(a, b, newEntity = "nth") {
  const result = b.kind === "pattern" ? nthPositionExpressionRuleEx(a, b, newEntity) : nthPositionRule(a, b, newEntity);
  return {
    name: nthPositionRule.name,
    inputParameters: extractKinds(a, b),
    question: `Vypo\u010Dti pozici ${result.agent} = ${formatEntity(a)}?`,
    result,
    options: isNumber(result.quantity) && b.kind === "pattern" ? [
      { tex: b.nthPosition, result: formatNumber(result.quantity), ok: true }
    ] : []
  };
}
function isQuestion(value) {
  return value?.result != null;
}
var globalFormatRatioAsLatex = true;
function inferenceRule(...args) {
  if (args.length < 1) {
    return null;
  }
  globalFormatRatioAsLatex = true;
  const value = inferenceRuleEx(...args);
  return isQuestion(value) ? value.result : value;
}
function inferenceRuleWithQuestion(children, { formatRatioAsLatex } = { formatRatioAsLatex: true }) {
  if (children.length < 1) {
    throw "inferenceRuleWithQuestion requires at least one child";
  }
  const last2 = children[children.length - 1];
  const predicates = children.slice(0, -1);
  globalFormatRatioAsLatex = formatRatioAsLatex;
  const result = predicates.length > 1 ? inferenceRuleEx(...predicates) : null;
  return result == null ? {
    name: predicates.find((d) => d.kind == "common-sense") != null ? "commonSense" : "unknownRule",
    inputParameters: predicates.map((d) => d.kind),
    question: last2.kind === "cont" ? containerQuestion(last2) : last2.kind === "comp" ? `${computeQuestion(last2.quantity)} porovn\xE1n\xED ${last2.agentA} a ${last2.agentB}` : last2.kind === "ratio" ? `Vyj\xE1d\u0159i jako pom\u011Br ${last2.part} k ${last2.whole}` : "Co lze vyvodit na z\xE1klad\u011B zadan\xFDch p\u0159edpoklad\u016F?",
    result: last2,
    options: []
  } : result;
}
function inferenceRuleEx(...args) {
  const [a, b, ...rest] = args;
  const last2 = rest?.length > 0 ? rest[rest.length - 1] : null;
  const kind = last2?.kind;
  if (last2 == null && a.kind == "eval-expr") {
    return inferEvalToQuantityRule([], a);
  }
  if (["sum-combine", "sum", "product-combine", "product", "gcd", "lcd", "sequence", "tuple", "eval-expr", "eval-formula", "alligation"].includes(last2?.kind)) {
    const arr = [a, b].concat(rest.slice(0, -1));
    if (last2.kind === "sequence") return inferToSequenceRule(arr);
    if (last2.kind === "gcd") return inferGcdRule(arr, last2);
    if (last2.kind === "lcd") return inferLcdRule(arr, last2);
    if (last2.kind === "eval-expr" || last2.kind === "eval-formula") return inferEvalToQuantityRule(arr, last2);
    if (last2.kind === "tuple") return tupleRule(arr, last2);
    if (["product-combine", "product"].includes(last2.kind)) return inferProductRule(arr, last2);
    if (["sum-combine", "sum"].includes(last2.kind)) return inferSumRule(arr, last2);
    if (last2.kind === "alligation") return inferAlligationRule(arr, last2);
    return null;
  } else if (last2?.kind === "ratios" && args.length > 3) {
    const arr = [a, b].concat(rest.slice(0, -1));
    if (arr.every((d) => d.kind === "comp-ratio")) return inferConvertRatioCompareToRatiosRule(arr, last2);
    if (arr.every((d) => d.kind === "cont")) return inferToRatiosRule(arr, last2);
    return null;
  } else if (a.kind === "eval-option" || b.kind === "eval-option") {
    if (a.kind === "eval-option") {
      return b.kind == "quota" ? inferEvalQuotaRemainderExprRule(b, a) : inferEvalToOptionRule(b, a);
    } else if (b.kind === "eval-option") {
      return a.kind == "quota" ? inferEvalQuotaRemainderExprRule(a, b) : inferEvalToOptionRule(a, b);
    } else {
      return null;
    }
  } else if (a.kind === "cont" && b.kind == "cont") {
    if (kind === "comp-diff") return inferToCompareDiffRule(a, b, last2);
    if (kind === "scale" || kind === "scale-invert") return inferToScaleRule(a, b, last2);
    if (kind === "slide" || kind === "slide-invert") return infetToSlideRule(a, b, last2);
    if (kind === "diff") return inferToDifferenceRule(a, b, last2);
    if (kind === "quota") return inferToQuotaRule(a, b, last2);
    if (kind === "delta") return inferToDeltaRule(a, b, last2);
    if (kind === "pythagoras") return inferPythagorasRule(a, b, last2);
    if (kind === "triangle-angle") return inferTriangleAngleRule(a, b, last2);
    if (kind === "rate") return inferToRateRule(a, b, last2);
    if (kind === "ratios") return inferToRatiosRule([a, b], last2);
    if (kind === "comp-ratio") return inferToRatioCompareRule(a, b, last2);
    if (kind === "ratio") return inferToPartWholeRatio(a, b, last2);
    if (kind === "linear-equation") return inferSolveEquationRule(a, b, last2);
    if (kind === "quadratic-equation") return inferSolveEquationRule(a, b, last2);
    return inferToCompareRule(a, b);
  } else if (a.kind === "delta" && b.kind == "delta") {
    return inferToCompareRule(a, b);
  } else if (a.kind === "comp-ratio" && b.kind === "comp-ratio" && kind === "ratios") {
    return inferConvertRatioCompareToRatiosRule([a, b], last2);
  } else if ((a.kind === "comp-ratio" || a.kind === "cont") && b.kind === "simplify-expr") {
    return inferSimplifyExprRule(a, b);
  } else if (a.kind === "simplify-expr" && (b.kind === "comp-ratio" || b.kind === "cont")) {
    return inferSimplifyExprRule(b, a);
  } else if ((a.kind === "cont" || a.kind === "rate" || a.kind === "quota") && (b.kind === "eval-expr" || b.kind === "eval-formula")) {
    return inferEvalToQuantityRule([a], b);
  } else if ((a.kind === "eval-expr" || a.kind === "eval-formula") && (b.kind === "cont" || b.kind === "rate" || b.kind === "quota")) {
    return inferEvalToQuantityRule([b], a);
  } else if (a.kind === "rate" && b.kind === "rate") {
    if (last2?.kind === "ratios") {
      return inferToRatiosRule([a, b], last2);
    }
    if (last2?.kind === "linear-equation") {
      return inferSolveEquationRule(a, b, last2);
    }
    if (last2?.kind === "rate") {
      return inferTrasitiveRateRule(a, b, last2);
    }
    if (last2?.kind === "comp-ratio") {
      return inferToRatioCompareRule(a, b, last2);
    }
    return inferRateRule(a, b);
  } else if ((a.kind === "cont" || a.kind === "comp") && b.kind === "unit") {
    return inferConvertToUnitRule(a, b);
  } else if (a.kind === "unit" && (b.kind === "cont" || b.kind === "comp")) {
    return inferConvertToUnitRule(b, a);
  } else if (a.kind === "rate" && b.kind === "unit") {
    return inferConvertToUnitAsRate(a, b);
  } else if (a.kind === "unit" && b.kind === "rate") {
    return inferConvertToUnitAsRate(b, a);
  } else if (a.kind === "cont" && b.kind === "round") {
    return inferRoundToRule(a, b);
  } else if (a.kind === "round" && b.kind === "cont") {
    return inferRoundToRule(b, a);
  } else if (a.kind === "cont" && b.kind === "floor") {
    return inferFloorToRule(a, b);
  } else if (a.kind === "floor" && b.kind === "cont") {
    return inferFloorToRule(b, a);
  } else if (a.kind === "cont" && b.kind === "ceil") {
    return inferCeilToRule(a, b);
  } else if (a.kind === "ceil" && b.kind === "cont") {
    return inferCeilToRule(b, a);
  } else if (a.kind === "cont" && b.kind === "invert") {
    return inferInvertToRule(a, b);
  } else if (a.kind === "invert" && b.kind === "cont") {
    return inferInvertToRule(b, a);
  } else if (a.kind === "cont" && (b.kind === "number-fraction-part" || b.kind === "number-decimal-part")) {
    return inferSplitDecimalAndFractionPartsRule(a, b);
  } else if ((a.kind === "number-fraction-part" || a.kind === "number-decimal-part") && b.kind === "cont") {
    return inferSplitDecimalAndFractionPartsRule(b, a);
  } else if ((a.kind === "cont" || a.kind === "rate") && b.kind === "comp-angle") {
    return inferAngleCompareRule(a, b);
  } else if (a.kind === "comp-angle" && (b.kind === "cont" || b.kind === "rate")) {
    return inferAngleCompareRule(b, a);
  } else if (a.kind === "convert-percent" && b.kind === "ratio") {
    return inferTogglePartWholeAsPercentRule(b);
  } else if (a.kind === "ratio" && b.kind === "convert-percent") {
    return inferTogglePartWholeAsPercentRule(a);
  } else if (a.kind === "ratio" && b.kind === "ratio") {
    return kind === "diff" ? inferToDifferenceAsRatioRule(a, b, last2) : kind === "comp-ratio" ? inferToPartWholeCompareRule(a, b) : inferTransitiveRatioRule(a, b);
  } else if (a.kind === "comp" && (b.kind === "cont" || b.kind === "rate")) {
    return kind === "comp-part-eq" && b.kind === "cont" ? inferPartEqualRule(a, b, last2.nthPart) : inferCompareRule(b, a);
  } else if ((a.kind === "cont" || a.kind == "rate") && b.kind === "comp") {
    return kind === "comp-part-eq" && a.kind === "cont" ? inferPartEqualRule(b, a, last2.nthPart) : inferCompareRule(a, b);
  } else if ((a.kind === "cont" || a.kind == "rate") && (b.kind === "cont" || b.kind == "quota" || b.kind === "rate") && kind == "rate") {
    return inferToRateRule(a, b, last2);
  } else if ((b.kind === "cont" || b.kind == "rate") && (a.kind === "cont" || a.kind == "quota" || a.kind === "rate") && kind == "rate") {
    return inferToRateRule(b, a, last2);
  } else if ((a.kind === "cont" || a.kind === "quota" || a.kind === "rate") && b.kind == "rate") {
    return kind === "ratio" ? inferToPartWholeRatio(b, a, last2) : kind === "quota" && a.kind === "cont" ? inferRateQuotaRule(a, b, last2) : inferRateRule(a, b);
  } else if (a.kind === "rate" && (b.kind == "cont" || b.kind === "quota" || b.kind === "rate")) {
    return kind === "ratio" ? inferToPartWholeRatio(a, b, last2) : kind === "quota" && b.kind === "cont" ? inferRateQuotaRule(b, a, last2) : inferRateRule(b, a);
  } else if (a.kind === "comp" && b.kind == "comp-ratio") {
    return kind === "comp" ? inferTransitiveCompareRule(a, b) : inferRatioCompareToCompareRule(b, a, kind === "nth-part" && last2);
  } else if (a.kind === "comp-ratio" && b.kind == "comp") {
    return kind === "comp" ? inferTransitiveCompareRule(b, a) : inferRatioCompareToCompareRule(a, b, kind === "nth-part" && last2);
  } else if (a.kind === "comp" && b.kind == "ratios") {
    return inferCompRatiosToCompRule(b, a, kind === "nth-part" && last2);
  } else if (a.kind === "ratios" && b.kind == "comp") {
    return inferCompRatiosToCompRule(a, b, kind === "nth-part" && last2);
  } else if (a.kind === "ratios-invert" && b.kind == "ratios") {
    return inferInvertRatiosRule(b, a);
  } else if (a.kind === "ratios" && b.kind == "ratios-invert") {
    return inferInvertRatiosRule(a, b);
  } else if (a.kind === "reverse" && b.kind == "ratios") {
    return inferReverseRatiosRule(b, a);
  } else if (a.kind === "ratios" && b.kind == "reverse") {
    return inferReverseRatiosRule(a, b);
  } else if (a.kind === "proportion" && b.kind == "ratios") {
    return inferProportionTwoPartRatioRule(b, a);
  } else if (a.kind === "ratios" && b.kind == "proportion") {
    return inferProportionTwoPartRatioRule(a, b);
  } else if (a.kind === "proportion" && b.kind == "comp-ratio") {
    return inferProportionRule(b, a);
  } else if (a.kind === "comp-ratio" && b.kind == "proportion") {
    return inferProportionRule(a, b);
  } else if (a.kind === "rest-quantity" && b.kind == "quota") {
    return inferRestQuantity(b, a);
  } else if (a.kind === "quota" && b.kind == "rest-quantity") {
    return inferRestQuantity(a, b);
  } else if (a.kind === "quota-quantity" && b.kind == "quota") {
    return inferQuotaQuantity(b, a);
  } else if (a.kind === "quota" && b.kind == "quota-quantity") {
    return inferQuotaQuantity(a, b);
  } else if (a.kind === "comp-ratio" && (b.kind === "cont" || b.kind === "rate")) {
    return inferRatioCompareRule(b, a, kind === "nth-part" && last2);
  } else if ((a.kind === "cont" || a.kind === "rate") && b.kind === "comp-ratio") {
    return inferRatioCompareRule(a, b, kind === "nth-part" && last2);
  } else if (a.kind === "comp-ratio" && b.kind === "convert-percent") {
    return inferConvertPercentRule(a);
  } else if (a.kind === "convert-percent" && b.kind === "comp-ratio") {
    return inferConvertPercentRule(b);
  } else if (a.kind === "complement-comp-ratio" && b.kind === "ratio") {
    return inferConvertPartWholeToRatioCompareRule(b, a);
  } else if (a.kind === "ratio" && b.kind === "complement-comp-ratio") {
    return inferConvertPartWholeToRatioCompareRule(a, b);
  } else if (a.kind === "comp-ratio" && b.kind === "ratio") {
    return b.ratio == null ? inferConvertRatioCompareToRatioRule(a) : inferPartWholeCompareRule(a, b);
  } else if (a.kind === "ratio" && b.kind === "comp-ratio") {
    return a.ratio == null ? inferConvertRatioCompareToRatioRule(b) : inferPartWholeCompareRule(b, a);
  } else if (a.kind === "comp-ratio" && b.kind === "ratios") {
    return a.ratio == null ? inferConvertTwoPartRatioToRatioCompareRule(b, a) : inferConvertRatioCompareToTwoPartRatioRule(a, b, kind === "ratios-base" && last2);
  } else if (a.kind === "ratios" && b.kind === "comp-ratio") {
    return b.ratio == null ? inferConvertTwoPartRatioToRatioCompareRule(a, b) : inferConvertRatioCompareToTwoPartRatioRule(b, a, kind === "ratios-base" && last2);
  } else if (a.kind === "comp-ratio" && b.kind === "invert-comp-ratio") {
    return inferInvertRatioCompareRule(a);
  } else if (a.kind === "invert-comp-ratio" && b.kind === "comp-ratio") {
    return inferInvertRatioCompareRule(b);
  } else if (a.kind === "comp-ratio" && b.kind === "comp-ratio") {
    return kind === "diff" ? inferToDifferenceAsRatioRule(a, b, last2) : inferTransitiveRatioCompareRule(a, b);
  } else if (a.kind === "ratios" && b.kind === "ratios") {
    return inferTransitiveRatiosCompareRule(a, b);
  } else if (a.kind === "cont" && b.kind === "ratio") {
    return inferPartToWholeRule(a, b);
  } else if (a.kind === "ratio" && b.kind === "cont") {
    return inferPartToWholeRule(b, a);
  } else if (a.kind === "complement" && b.kind === "ratio") {
    return inferPartWholeComplementRule(a, b);
  } else if (a.kind === "ratio" && b.kind === "complement") {
    return inferPartWholeComplementRule(b, a);
  } else if (a.kind === "nth-part" && b.kind === "ratios") {
    return kind === "ratio" ? inferConvertPartToPartToPartWholeRule(a, b, last2) : null;
  } else if (a.kind === "ratios" && b.kind === "nth-part") {
    return kind === "ratio" ? inferConvertPartToPartToPartWholeRule(b, a, last2) : null;
  } else if (a.kind === "rate" && b.kind == "ratios") {
    if (kind === "nth-factor") {
      return inferNthPartFactorByRule(b, a, last2);
    } else if (kind === "nth-scale") {
      return inferNthPartScaleByRule(b, a, last2);
    } else {
      return inferPartToPartRule(a, b, kind === "nth-part" && last2);
    }
  } else if (a.kind === "ratios" && b.kind == "rate") {
    if (kind === "nth-factor") {
      return inferNthPartFactorByRule(a, b, last2);
    } else if (kind === "nth-scale") {
      return inferNthPartScaleByRule(a, b, last2);
    } else {
      return inferPartToPartRule(b, a, kind === "nth-part" && last2);
    }
  } else if (a.kind === "cont" && b.kind == "balanced-partition") {
    return inferBalancedPartitionRule(a, b, kind === "nth-part" && last2);
  } else if (a.kind === "balanced-partition" && b.kind == "cont") {
    return inferBalancedPartitionRule(b, a, kind === "nth-part" && last2);
  } else if (a.kind === "cont" && b.kind == "ratios") {
    return kind === "scale" ? inferMapRatiosByFactorRule(b, a) : kind === "scale-invert" ? inferMapRatiosByFactorRule(b, a, true) : kind === "nth-factor" ? inferNthPartFactorByRule(b, a, last2) : kind === "nth-part" ? inferPartToPartRule(a, b, last2) : inferPartToPartRule(a, b);
  } else if (a.kind === "ratios" && b.kind == "cont") {
    return kind === "scale" ? inferMapRatiosByFactorRule(a, b) : kind === "scale-invert" ? inferMapRatiosByFactorRule(a, b, true) : kind === "nth-factor" ? inferNthPartFactorByRule(a, b, last2) : kind === "nth-part" ? inferPartToPartRule(b, a, last2) : inferPartToPartRule(b, a);
  } else if (a.kind === "ratios" && b.kind === "quota") {
    return inferPartToPartRule(b, a);
  } else if (a.kind === "quota" && b.kind === "ratios") {
    return inferPartToPartRule(a, b);
  } else if (a.kind === "cont" && b.kind === "comp-diff") {
    return inferCompareDiffRule(a, b);
  } else if (a.kind === "comp-diff" && b.kind === "cont") {
    return inferCompareDiffRule(b, a);
  } else if (a.kind === "sequence" && b.kind === "cont") {
    return kind === "nth" ? inferNthPositionRule(b, a, last2.entity) : inferNthTermRule(b, a);
  } else if (a.kind === "cont" && b.kind === "sequence") {
    return kind === "nth" ? inferNthPositionRule(a, b, last2.entity) : inferNthTermRule(a, b);
  } else if (a.kind === "pattern" && b.kind === "cont") {
    return kind === "nth" ? inferNthPositionRule(b, a, last2.entity) : inferNthTermRule(b, a);
  } else if (a.kind === "cont" && b.kind === "pattern") {
    return kind === "nth" ? inferNthPositionRule(a, b, last2.entity) : inferNthTermRule(a, b);
  } else if (a.kind === "cont" && b.kind === "transfer") {
    return inferTransferRule(a, b, "after");
  } else if (a.kind === "transfer" && b.kind === "cont") {
    return inferTransferRule(b, a, "before");
  } else if (a.kind === "cont" && b.kind === "delta") {
    return inferDeltaRule(a, b, "after");
  } else if (a.kind === "delta" && b.kind === "cont") {
    return inferDeltaRule(b, a, "before");
  } else if (a.kind === "comp" && b.kind === "delta") {
    return inferConvertCompareToDeltaRule(a, b);
  } else if (a.kind === "delta" && b.kind === "comp") {
    return inferConvertDeltaToCompareRule(a, b);
  } else if (a.kind === "comp" && b.kind === "comp") {
    return inferCompareToRateRule(b, a, kind === "rate" && last2);
  } else {
    return null;
  }
}
function abs(v) {
  return Math.abs(v);
}
function gcdCalc(numbers) {
  let num = 2, res = 1;
  while (num <= Math.min(...numbers)) {
    if (numbers.every((n) => n % num === 0)) {
      res = num;
    }
    num++;
  }
  return res;
}
function lcdCalcEx(a, b) {
  return abs(a * b) / gcdCalc([a, b]);
}
function lcdCalc(numbers) {
  return numbers.reduce((acc, num) => lcdCalcEx(acc, num), 1);
}
function sequencer(sequence) {
  if (sequence.length < 2) {
    throw "Insufficient Data";
  }
  const commonDifference = sequence[1] - sequence[0];
  const isArithmetic = sequence.every(
    (_, i, arr) => i < 2 || arr[i] - arr[i - 1] === commonDifference
  );
  if (isArithmetic) {
    return {
      kind: "arithmetic",
      sequence,
      commonDifference
    };
  }
  const commonRatio = sequence[1] / sequence[0];
  const isGeometric = sequence.every(
    (_, i, arr) => i < 2 || arr[i] / arr[i - 1] === commonRatio
  );
  if (isGeometric) {
    return {
      kind: "geometric",
      sequence,
      commonRatio
    };
  }
  const differences = sequence.map(
    (_, i, arr) => i === 0 ? null : arr[i] - arr[i - 1]
  ).slice(1);
  const secondDifferences = differences.map(
    (_, i, arr) => i === 0 ? null : arr[i] - arr[i - 1]
  ).slice(1);
  const isQuadratic = secondDifferences.every(
    (value) => value === secondDifferences[0]
  );
  if (isQuadratic) {
    const [a, b] = sequence;
    return {
      kind: "quadratic",
      sequence,
      secondDifference: secondDifferences[0]
    };
  }
  throw "Unknown Sequence";
}
function nthQuadraticElements(firstElement, secondElement, secondDifference) {
  const A = secondDifference / 2;
  const B = secondElement - firstElement - 3 * A;
  const C = firstElement - (A + B);
  return { A, B, C };
}
function nthQuadraticElementFromDifference(firstElement, secondElement, secondDifference, n) {
  const { A, B, C } = nthQuadraticElements(firstElement, secondElement, secondDifference);
  return A * n ** 2 + B * n + C;
}
function findPositionInQuadraticSequence(nthTermValue, first, second, secondDifference) {
  const A = secondDifference / 2;
  const B = second - first - 3 * A;
  const C = first - A - B;
  const delta = B ** 2 - 4 * A * (C - nthTermValue);
  if (delta < 0) {
    throw new Error("No valid position exists for the given values.");
  }
  const n1 = (-B + Math.sqrt(delta)) / (2 * A);
  const n2 = (-B - Math.sqrt(delta)) / (2 * A);
  if (Number.isInteger(n1) && n1 > 0) return n1;
  if (Number.isInteger(n2) && n2 > 0) return n2;
  throw new Error("The given values do not correspond to a valid position in the sequence.");
}
function primeFactorization(numbers) {
  const getPrimeFactors = (num) => {
    const factors = [];
    let divisor = 2;
    while (num >= 2) {
      while (num % divisor === 0) {
        factors.push(divisor);
        num = num / divisor;
      }
      divisor++;
    }
    return factors;
  };
  return numbers.map(getPrimeFactors);
}
function gcdFromPrimeFactors(primeFactors2) {
  const intersection2 = (arr1, arr2) => {
    const result = [];
    const countMap = /* @__PURE__ */ new Map();
    for (const num of arr1) {
      countMap.set(num, (countMap.get(num) || 0) + 1);
    }
    for (const num of arr2) {
      if (countMap.get(num)) {
        result.push(num);
        countMap.set(num, countMap.get(num) - 1);
      }
    }
    return result;
  };
  return primeFactors2.reduce((acc, curr) => intersection2(acc, curr), primeFactors2[0] || []);
}
function lcdFromPrimeFactors(primeFactors2) {
  const union = (arr1, arr2) => {
    const result = [];
    const countMap = /* @__PURE__ */ new Map();
    for (const num of arr1) {
      countMap.set(num, (countMap.get(num) || 0) + 1);
    }
    for (const num of arr2) {
      countMap.set(num, Math.max(countMap.get(num) || 0, (countMap.get(num) || 0) + 1));
    }
    for (const [num, count] of countMap.entries()) {
      for (let i = 0; i < count; i++) {
        result.push(num);
      }
    }
    return result;
  };
  return primeFactors2.reduce((acc, curr) => union(acc, curr), []);
}
function ratiosToBaseForm(ratios2) {
  let precision = 1e6;
  let nums = ratios2.map((r) => Math.round(r * precision));
  function gcd3(a, b) {
    return b === 0 ? a : gcd3(b, a % b);
  }
  let overallGCD = nums.reduce((a, b) => gcd3(a, b));
  return nums.map((v) => v / overallGCD);
}
function computeOtherAngle(a, relationship) {
  const quantity = a.quantity;
  switch (relationship) {
    case "complementary":
      return isNumber(quantity) ? 90 - quantity : wrapToQuantity(`90 - a.quantity`, { a });
    // Sum must be 90°
    case "supplementary":
    case "sameSide":
      return isNumber(quantity) ? 180 - quantity : wrapToQuantity(`180 - a.quantity`, { a });
    // Sum must be 180°      
    case "opposite":
    case "corresponding":
    case "alternate":
    case "alternate-interior":
    case "alternate-exterior":
    case "axially-symmetric":
    case "isosceles-triangle-equal-at-the-base":
    case "equilateral-triangle":
    case "opposite-in-parallelogram":
      return isNumber(quantity) ? quantity : wrapToQuantity(`a.quantity`, { a });
    // Equal angles
    case "isosceles-triangle-at-the-apex":
      return isNumber(quantity) ? 180 - quantity * 2 : wrapToQuantity(`180 - (a.quantity * 2)`, { a });
    // apex compute
    case "isosceles-triangle-at-the-base":
      return isNumber(quantity) ? (180 - quantity) / 2 : wrapToQuantity(`(180 - a.quantity) / 2`, { a });
    // base compute
    default:
      throw "Unknown Angle Relationship";
  }
}
function formatAngle(relationship) {
  switch (relationship) {
    case "complementary":
      return "dopl\u0148kov\xFD";
    case "supplementary":
      return "vedlej\u0161\xED";
    case "sameSide":
      return "p\u0159ilehl\xFD";
    case "opposite":
      return "vrcholov\xFD";
    case "corresponding":
      return "souhlasn\xFD";
    case "alternate":
      return "st\u0159\xEDdav\xFD";
    case "alternate-interior":
      return "st\u0159\xEDdav\xFD vnit\u0159n\xED";
    case "alternate-exterior":
      return "st\u0159\xEDdav\xFD vn\u011Bj\u0161\xED";
    case "axially-symmetric":
      return "osov\u011B soum\u011Brn\xFD";
    case "isosceles-triangle-equal-at-the-base":
      return "shodnost \xFAhl\u016F p\u0159i z\xE1kadn\u011B rovnoramenn\xE9ho troj\xFAheln\xEDku";
    case "isosceles-triangle-at-the-base":
      return "vrcholov\xFD \xFAhel k \xFAhlu p\u0159i z\xE1kadn\u011B rovnoramenn\xE9ho troj\xFAheln\xEDku";
    case "isosceles-triangle-at-the-apex":
      return "\xFAhel p\u0159i z\xE1kladn\u011B k vrcholov\xE9mu \xFAhlu rovnoramenn\xE9ho troj\xFAheln\xEDku";
    case "equilateral-triangle":
      return "shodnost v\u0161ech \xFAhl\u016F v rovnostrann\xE9m troj\xFAheln\xEDku";
    case "opposite-in-parallelogram":
      return "shodnost prot\u011Bj\u0161\xEDch \xFAhl\u016F v rovnob\u011B\u017En\xEDku";
    default:
      throw "Nezn\xE1m\xFD vztah";
  }
}
function sequenceOptions(seqType) {
  return [
    { tex: "stejn\xFD rozd\xEDl", result: `${seqType.kind === "arithmetic" ? formatNumber(seqType.commonDifference) : "chybn\u011B"}`, ok: seqType.kind === "arithmetic" },
    { tex: "stejn\xFD druh\xFD rozd\xEDl", result: `${seqType.kind === "quadratic" ? formatNumber(seqType.secondDifference) : "chybn\u011B"}`, ok: seqType.kind === "quadratic" },
    { tex: "stejn\xFD pom\u011Br", result: `${seqType.kind === "geometric" ? formatNumber(seqType.commonRatio) : "chybn\u011B"}`, ok: seqType.kind === "geometric" }
  ];
}
function formatSequencePattern(seqType) {
  const d = sequenceOptions(seqType).find((d2) => d2.ok === true);
  return d != null ? `${d.tex} = ${d.result}` : "N/A";
}
function normalizeToAgent(agent) {
  return Array.isArray(agent) ? agent : [agent];
}
function joinAgent(a) {
  return Array.isArray(a) ? a.join() : a;
}
function singleAgent(a) {
  if (Array.isArray(a)) {
    if (a.length > 1) {
      throw `Multiple agents found ${a.join()}.`;
    }
    return a[0];
  } else {
    return a;
  }
}
function arrayDiffs(arr1, arr2) {
  const set1 = new Set(arr1);
  const set2 = new Set(arr2);
  const intersection2 = [];
  const onlyInArr1 = [];
  const onlyInArr2 = [];
  for (const item of set1) {
    if (set2.has(item)) {
      intersection2.push(item);
    } else {
      onlyInArr1.push(item);
    }
  }
  for (const item of set2) {
    if (!set1.has(item)) {
      onlyInArr2.push(item);
    }
  }
  return [
    onlyInArr1,
    onlyInArr2
  ];
}
function complementAgent(a, b) {
  const setB = new Set(b);
  return a.filter((x) => !setB.has(x));
}
function intersection(...arrays) {
  if (arrays.length === 0) return [];
  arrays.sort((a, b) => a.length - b.length);
  return arrays[0].filter(
    (item) => arrays.slice(1).every((arr) => arr.includes(item))
  );
}
function complementSingleAgent(a, arr) {
  if (a.length === 1) return a[0];
  const complements = complementAgent(a, arr.length > 1 ? intersection(...arr) : arr[0]);
  return singleAgent(complements.join());
}
function equalAgent(f, s) {
  const a = normalizeToAgent(f);
  const b = normalizeToAgent(s);
  return a.join() === b.join() || a.some((d) => b.includes(d));
}
function mergeAgents(f, s) {
  return [.../* @__PURE__ */ new Set([...f, ...normalizeToAgent(s)])];
}
function mergeAgent(agent, newAgent, array) {
  const arr = Array.isArray(array) ? array : [array];
  const i = arr.indexOf(agent);
  return i !== -1 ? arr.toSpliced(i, 1, newAgent) : newAgent;
}
function isEntityBase(value) {
  return value.entity != null;
}
function toEntity(entity) {
  return isEntityBase(entity) ? entity : { entity };
}
function isSameEntity(eF, eS) {
  const f = isEntityBase(eF) ? eF : toEntity(eF);
  const s = isEntityBase(eS) ? eS : toEntity(eS);
  return f.entity == s.entity && f.unit == s.unit;
}
function extractKinds(...args) {
  return args.filter((d) => d != null && d.kind != null).map((d) => d.kind);
}
function isNumber(quantity) {
  return typeof quantity === "number";
}
function isExpressionNode(quantity) {
  return quantity?.expression != null;
}
function areNumbers(ratios2) {
  return ratios2.every((d) => isNumber(d));
}
function areTupleNumbers(ratios2) {
  return ratios2.every((d) => d.every((d2) => isNumber(d2)));
}
function wrapToQuantity(expression, context) {
  return { expression, context: convertContext(context) };
}
function wrapToRatio(expression, context) {
  return { expression, context: convertContext(context) };
}
function convertContext(context) {
  return Object.entries(context).reduce((out, [key, value]) => {
    out[key] = isRatioPredicate(value) && isNumber(value.ratio) ? {
      ...value,
      ratio: helpers.convertToFraction(value.ratio)
    } : value;
    return out;
  }, {});
}
function formatNumber(d) {
  return d.toLocaleString("cs-CZ", { maximumFractionDigits: 6, minimumFractionDigits: 0 });
}
function formatRatio(d, asPercent) {
  if (asPercent) return `${formatNumber(d * 100)}`;
  return globalFormatRatioAsLatex ? helpers.convertToFractionAsLatex(d) : d > -2 && d < 2 ? helpers.convertToFraction(d) : formatNumber(d);
}
function containerQuestion(d) {
  return `${computeQuestion(d.quantity)} ${d.agent}${formatEntity(d)}?`;
}
function computeQuestion(d) {
  return isNumber(d) ? "Vypo\u010Dti" : "Vyj\xE1d\u0159i v\xFDrazem s prom\u011Bnnou";
}
function toGenerAgent(a) {
  return {
    kind: "cont",
    agent: [a.entity],
    quantity: a.quantity,
    entity: ""
  };
}
function formatEntity(d) {
  return d.entity || d.unit ? `(${[d.unit, d.entity].filter((d2) => d2 != null && d2 != "").join(" ")})` : "";
}
function resultAsQuestion(result, { name, inputParameters }) {
  return {
    name,
    inputParameters,
    question: "",
    result,
    options: []
  };
}
function formatOrder(order) {
  switch (order) {
    case 1:
      return "jednotky";
    case 10:
      return "des\xEDtky";
    case 100:
      return "stovky";
    case 1e3:
      return "tis\xEDce";
    default:
      return order;
  }
}
function getAgentName(agent, transferOrder) {
  const name = transferOrder === "before" ? agent.nameBefore : agent.nameAfter;
  return name ?? agent.name;
}
var unique = (value, index, array) => array.indexOf(value) === index;
var regexSqrt = /sqrt\s*(?:\(([^)]+)\)|([A-Za-z0-9+\-*/\s]+))/g;
function replaceSqrt(str) {
  return str.replace(regexSqrt, "\\sqrt{$1$2}");
}
var formulaRegistry = {
  circumReference: {
    square: {
      name: "Obvod \u010Dtverce",
      description: "Vypo\u010D\xEDt\xE1 obvod \u010Dtverce ze strany a, nebo stranu z obvodu.",
      params: ["o", "a"],
      formula: {
        "o": "4 * a",
        "a": "o / 4"
      }
    },
    rectangle: {
      name: "Obvod obd\xE9ln\xEDku",
      description: "Vypo\u010D\xEDt\xE1 obvod obd\xE9ln\xEDku ze stran a, b nebo nezn\xE1mou stranu.",
      params: ["o", "a", "b"],
      formula: {
        "o": "2 * (a + b)",
        "a": "(o / 2) - b",
        "b": "(o / 2) - a"
      }
    },
    circle: {
      name: "Obvod kruhu (d\xE9lka kru\u017Enice)",
      description: "Vypo\u010D\xEDt\xE1 obvod kruhu z polom\u011Bru nebo pr\u016Fm\u011Bru.",
      params: ["o", "r", "d"],
      formula: {
        "o": "2 * \u03C0 * r",
        "r": "o / (2 * \u03C0)",
        "d": "o / \u03C0"
      }
    },
    triangle: {
      name: "Obvod troj\xFAheln\xEDku",
      description: "Vypo\u010D\xEDt\xE1 obvod troj\xFAheln\xEDku z d\xE9lek stran.",
      params: ["o", "a", "b", "c"],
      formula: {
        "o": "a + b + c",
        "a": "o - (b + c)",
        "b": "o - (a + c)",
        "c": "o - (a + b)"
      }
    }
  },
  surfaceArea: {
    circle: {
      name: "Obsah kruhu",
      description: "Vzorce pro obsah kruhu",
      params: ["S", "o", "r", "d"],
      formula: {
        "S": "\u03C0 * r^2",
        "r": "sqrt(S / \u03C0)",
        // Poloměr z obsahu
        "d": "2 * sqrt(S / \u03C0)"
      }
    },
    square: {
      name: "Obsah \u010Dtverce",
      description: "Vypo\u010D\xEDt\xE1 obsah \u010Dtverce ze strany a, nebo stranu z obsahu.",
      params: ["S", "a"],
      formula: {
        "S": "a^2",
        "a": "sqrt(S)"
      }
    },
    rectangle: {
      name: "Obsah obd\xE9ln\xEDku",
      description: "Vypo\u010D\xEDt\xE1 obsah obd\xE9ln\xEDku ze stran a, b nebo nezn\xE1mou stranu.",
      params: ["S", "a", "b"],
      formula: {
        "S": "a * b",
        "a": "S / b",
        "b": "S / a"
      }
    },
    triangle: {
      name: "Obsah troj\xFAheln\xEDku",
      description: "Obsah z d\xE9lky z\xE1kladny a v\xFD\u0161ky.",
      params: ["S", "b", "h"],
      formula: {
        "S": "1/2 * b * h",
        "b": "2 * S / h",
        "h": "2 * S / b"
      }
    },
    cube: {
      name: "Povrch krychle",
      description: "Vypo\u010D\xEDt\xE1 povrch krychle ze strany a.",
      params: ["S", "a"],
      formula: {
        "S": "6 * a^2",
        "a": "sqrt(S / 6)"
      }
    },
    cuboid: {
      name: "Povrch kv\xE1dru",
      description: "Vypo\u010D\xEDt\xE1 povrch kv\xE1dru ze stran a, b a c.",
      params: ["S", "a", "b", "c"],
      formula: {
        "S": "2 * (a * b + a * c + b * c)",
        // Řešení pro neznámou stranu je složitější, ale lze ho přesto definovat:
        "a": "(S - 2 * b * c) / (2 * (b + c))",
        "b": "(S - 2 * a * c) / (2 * (a + c))",
        "c": "(S - 2 * a * b) / (2 * (a + b))"
      }
    },
    cylinder: {
      name: "Povrch v\xE1lce",
      description: "Vypo\u010D\xEDt\xE1 povrch v\xE1lce z polom\u011Bru r a v\xFD\u0161ky v.",
      params: ["S", "r", "v"],
      formula: {
        "S": "2 * \u03C0 * r * (r + v)",
        "v": "S / (2 * \u03C0 * r) - r"
        // Výpočet poloměru je kvadratická rovnice, pro jednoduchost zde není explicitní
      }
    },
    sphere: {
      name: "Povrch koule",
      description: "Vypo\u010D\xEDt\xE1 povrch koule z polom\u011Bru r.",
      params: ["S", "r"],
      formula: {
        "S": "4 * r^2 * \u03C0",
        "r": "sqrt(S / (4 * \u03C0))"
        // Poloměr z povrchu
      }
    }
  },
  // Kategorie vzorců pro objem
  volume: {
    // Formula for a cube
    cube: {
      name: "Objem krychle",
      formula: {
        "V": "a * a * a",
        "a": "V / (a * a)"
      },
      params: ["V", "a"],
      description: "Vypo\u010D\xEDt\xE1 objem krychle ze strany a nebo stranu z objemu."
    },
    // Vzorec pro kvádr
    cuboid: {
      name: "Objem kv\xE1dru",
      description: "Vypo\u010D\xEDt\xE1 objem kv\xE1dru nebo jednu stranu.",
      params: ["V", "a", "b", "c"],
      formula: {
        "V": "a * b * c",
        "a": "V / (b * c)",
        "b": "V / (a * c)",
        "c": "V / (a * b)"
      }
    },
    // Vzorec pro válec
    cylinder: {
      name: "Objem v\xE1lce",
      description: "Vypo\u010D\xEDt\xE1 objem v\xE1lce, polom\u011Br nebo v\xFD\u0161ku.",
      params: ["V", "r", "h"],
      formula: {
        "V": "\u03C0 * r^2 * h",
        "h": "V / (\u03C0 * r^2)",
        "r": "sqrt(V / (\u03C0 * h))"
      }
    },
    sphere: {
      name: "Objem koule",
      description: "Vypo\u010D\xEDt\xE1 objem koule z polom\u011Bru r.",
      params: ["V", "r"],
      formula: {
        "V": "(4/3) * r^3 * \u03C0 ",
        "r": "pow((3 * V) / (4 * \u03C0), 1/3)"
        // Poloměr z objemu (odmocnina třetího stupně)
      }
    },
    // Vzorec pro kvádr
    baseArea: {
      name: "Objem z podstavy",
      description: "Vypo\u010D\xEDt\xE1 objem z podstavy.",
      params: ["V", "S", "h"],
      formula: {
        "V": "S * h",
        "h": "V / S",
        "S": "V / h"
      }
    }
  },
  // Vzorce pro výpočty v = s/t
  speed: {
    name: "Rychlost, dr\xE1ha, \u010Das",
    description: "Vztah mezi rychlost\xED, dr\xE1hou a \u010Dasem.",
    params: ["v", "s", "t"],
    formula: {
      "s": "v * t",
      "v": "s / t",
      "t": "s / v"
    }
  },
  squareRoot: {
    name: "Druh\xE1 mocnina a odmocnina",
    description: "Vypo\u010D\xEDt\xE1 druhou mocninu nebo odmocninu.",
    params: ["y", "x"],
    formula: {
      "y": "x * x",
      // Alternativně 'x^2'
      "x": "sqrt(y)"
    }
  }
};

// node_modules/fraction.js/dist/fraction.mjs
if (typeof BigInt === "undefined") BigInt = function(n) {
  if (isNaN(n)) throw new Error("");
  return n;
};
var C_ZERO = BigInt(0);
var C_ONE = BigInt(1);
var C_TWO = BigInt(2);
var C_FIVE = BigInt(5);
var C_TEN = BigInt(10);
var MAX_CYCLE_LEN = 2e3;
var P = {
  "s": C_ONE,
  "n": C_ZERO,
  "d": C_ONE
};
function assign(n, s) {
  try {
    n = BigInt(n);
  } catch (e) {
    throw InvalidParameter();
  }
  return n * s;
}
function trunc(x) {
  return typeof x === "bigint" ? x : Math.floor(x);
}
function newFraction(n, d) {
  if (d === C_ZERO) {
    throw DivisionByZero();
  }
  const f = Object.create(Fraction.prototype);
  f["s"] = n < C_ZERO ? -C_ONE : C_ONE;
  n = n < C_ZERO ? -n : n;
  const a = gcd2(n, d);
  f["n"] = n / a;
  f["d"] = d / a;
  return f;
}
function factorize(num) {
  const factors = {};
  let n = num;
  let i = C_TWO;
  let s = C_FIVE - C_ONE;
  while (s <= n) {
    while (n % i === C_ZERO) {
      n /= i;
      factors[i] = (factors[i] || C_ZERO) + C_ONE;
    }
    s += C_ONE + C_TWO * i++;
  }
  if (n !== num) {
    if (n > 1)
      factors[n] = (factors[n] || C_ZERO) + C_ONE;
  } else {
    factors[num] = (factors[num] || C_ZERO) + C_ONE;
  }
  return factors;
}
var parse = function(p1, p2) {
  let n = C_ZERO, d = C_ONE, s = C_ONE;
  if (p1 === void 0 || p1 === null) {
  } else if (p2 !== void 0) {
    if (typeof p1 === "bigint") {
      n = p1;
    } else if (isNaN(p1)) {
      throw InvalidParameter();
    } else if (p1 % 1 !== 0) {
      throw NonIntegerParameter();
    } else {
      n = BigInt(p1);
    }
    if (typeof p2 === "bigint") {
      d = p2;
    } else if (isNaN(p2)) {
      throw InvalidParameter();
    } else if (p2 % 1 !== 0) {
      throw NonIntegerParameter();
    } else {
      d = BigInt(p2);
    }
    s = n * d;
  } else if (typeof p1 === "object") {
    if ("d" in p1 && "n" in p1) {
      n = BigInt(p1["n"]);
      d = BigInt(p1["d"]);
      if ("s" in p1)
        n *= BigInt(p1["s"]);
    } else if (0 in p1) {
      n = BigInt(p1[0]);
      if (1 in p1)
        d = BigInt(p1[1]);
    } else if (typeof p1 === "bigint") {
      n = p1;
    } else {
      throw InvalidParameter();
    }
    s = n * d;
  } else if (typeof p1 === "number") {
    if (isNaN(p1)) {
      throw InvalidParameter();
    }
    if (p1 < 0) {
      s = -C_ONE;
      p1 = -p1;
    }
    if (p1 % 1 === 0) {
      n = BigInt(p1);
    } else if (p1 > 0) {
      let z = 1;
      let A = 0, B = 1;
      let C = 1, D = 1;
      let N = 1e7;
      if (p1 >= 1) {
        z = 10 ** Math.floor(1 + Math.log10(p1));
        p1 /= z;
      }
      while (B <= N && D <= N) {
        let M = (A + C) / (B + D);
        if (p1 === M) {
          if (B + D <= N) {
            n = A + C;
            d = B + D;
          } else if (D > B) {
            n = C;
            d = D;
          } else {
            n = A;
            d = B;
          }
          break;
        } else {
          if (p1 > M) {
            A += C;
            B += D;
          } else {
            C += A;
            D += B;
          }
          if (B > N) {
            n = C;
            d = D;
          } else {
            n = A;
            d = B;
          }
        }
      }
      n = BigInt(n) * BigInt(z);
      d = BigInt(d);
    }
  } else if (typeof p1 === "string") {
    let ndx = 0;
    let v = C_ZERO, w = C_ZERO, x = C_ZERO, y = C_ONE, z = C_ONE;
    let match = p1.replace(/_/g, "").match(/\d+|./g);
    if (match === null)
      throw InvalidParameter();
    if (match[ndx] === "-") {
      s = -C_ONE;
      ndx++;
    } else if (match[ndx] === "+") {
      ndx++;
    }
    if (match.length === ndx + 1) {
      w = assign(match[ndx++], s);
    } else if (match[ndx + 1] === "." || match[ndx] === ".") {
      if (match[ndx] !== ".") {
        v = assign(match[ndx++], s);
      }
      ndx++;
      if (ndx + 1 === match.length || match[ndx + 1] === "(" && match[ndx + 3] === ")" || match[ndx + 1] === "'" && match[ndx + 3] === "'") {
        w = assign(match[ndx], s);
        y = C_TEN ** BigInt(match[ndx].length);
        ndx++;
      }
      if (match[ndx] === "(" && match[ndx + 2] === ")" || match[ndx] === "'" && match[ndx + 2] === "'") {
        x = assign(match[ndx + 1], s);
        z = C_TEN ** BigInt(match[ndx + 1].length) - C_ONE;
        ndx += 3;
      }
    } else if (match[ndx + 1] === "/" || match[ndx + 1] === ":") {
      w = assign(match[ndx], s);
      y = assign(match[ndx + 2], C_ONE);
      ndx += 3;
    } else if (match[ndx + 3] === "/" && match[ndx + 1] === " ") {
      v = assign(match[ndx], s);
      w = assign(match[ndx + 2], s);
      y = assign(match[ndx + 4], C_ONE);
      ndx += 5;
    }
    if (match.length <= ndx) {
      d = y * z;
      s = /* void */
      n = x + d * v + z * w;
    } else {
      throw InvalidParameter();
    }
  } else if (typeof p1 === "bigint") {
    n = p1;
    s = p1;
    d = C_ONE;
  } else {
    throw InvalidParameter();
  }
  if (d === C_ZERO) {
    throw DivisionByZero();
  }
  P["s"] = s < C_ZERO ? -C_ONE : C_ONE;
  P["n"] = n < C_ZERO ? -n : n;
  P["d"] = d < C_ZERO ? -d : d;
};
function modpow(b, e, m) {
  let r = C_ONE;
  for (; e > C_ZERO; b = b * b % m, e >>= C_ONE) {
    if (e & C_ONE) {
      r = r * b % m;
    }
  }
  return r;
}
function cycleLen(n, d) {
  for (; d % C_TWO === C_ZERO; d /= C_TWO) {
  }
  for (; d % C_FIVE === C_ZERO; d /= C_FIVE) {
  }
  if (d === C_ONE)
    return C_ZERO;
  let rem = C_TEN % d;
  let t = 1;
  for (; rem !== C_ONE; t++) {
    rem = rem * C_TEN % d;
    if (t > MAX_CYCLE_LEN)
      return C_ZERO;
  }
  return BigInt(t);
}
function cycleStart(n, d, len) {
  let rem1 = C_ONE;
  let rem2 = modpow(C_TEN, len, d);
  for (let t = 0; t < 300; t++) {
    if (rem1 === rem2)
      return BigInt(t);
    rem1 = rem1 * C_TEN % d;
    rem2 = rem2 * C_TEN % d;
  }
  return 0;
}
function gcd2(a, b) {
  if (!a)
    return b;
  if (!b)
    return a;
  while (1) {
    a %= b;
    if (!a)
      return b;
    b %= a;
    if (!b)
      return a;
  }
}
function Fraction(a, b) {
  parse(a, b);
  if (this instanceof Fraction) {
    a = gcd2(P["d"], P["n"]);
    this["s"] = P["s"];
    this["n"] = P["n"] / a;
    this["d"] = P["d"] / a;
  } else {
    return newFraction(P["s"] * P["n"], P["d"]);
  }
}
var DivisionByZero = function() {
  return new Error("Division by Zero");
};
var InvalidParameter = function() {
  return new Error("Invalid argument");
};
var NonIntegerParameter = function() {
  return new Error("Parameters must be integer");
};
Fraction.prototype = {
  "s": C_ONE,
  "n": C_ZERO,
  "d": C_ONE,
  /**
   * Calculates the absolute value
   *
   * Ex: new Fraction(-4).abs() => 4
   **/
  "abs": function() {
    return newFraction(this["n"], this["d"]);
  },
  /**
   * Inverts the sign of the current fraction
   *
   * Ex: new Fraction(-4).neg() => 4
   **/
  "neg": function() {
    return newFraction(-this["s"] * this["n"], this["d"]);
  },
  /**
   * Adds two rational numbers
   *
   * Ex: new Fraction({n: 2, d: 3}).add("14.9") => 467 / 30
   **/
  "add": function(a, b) {
    parse(a, b);
    return newFraction(
      this["s"] * this["n"] * P["d"] + P["s"] * this["d"] * P["n"],
      this["d"] * P["d"]
    );
  },
  /**
   * Subtracts two rational numbers
   *
   * Ex: new Fraction({n: 2, d: 3}).add("14.9") => -427 / 30
   **/
  "sub": function(a, b) {
    parse(a, b);
    return newFraction(
      this["s"] * this["n"] * P["d"] - P["s"] * this["d"] * P["n"],
      this["d"] * P["d"]
    );
  },
  /**
   * Multiplies two rational numbers
   *
   * Ex: new Fraction("-17.(345)").mul(3) => 5776 / 111
   **/
  "mul": function(a, b) {
    parse(a, b);
    return newFraction(
      this["s"] * P["s"] * this["n"] * P["n"],
      this["d"] * P["d"]
    );
  },
  /**
   * Divides two rational numbers
   *
   * Ex: new Fraction("-17.(345)").inverse().div(3)
   **/
  "div": function(a, b) {
    parse(a, b);
    return newFraction(
      this["s"] * P["s"] * this["n"] * P["d"],
      this["d"] * P["n"]
    );
  },
  /**
   * Clones the actual object
   *
   * Ex: new Fraction("-17.(345)").clone()
   **/
  "clone": function() {
    return newFraction(this["s"] * this["n"], this["d"]);
  },
  /**
   * Calculates the modulo of two rational numbers - a more precise fmod
   *
   * Ex: new Fraction('4.(3)').mod([7, 8]) => (13/3) % (7/8) = (5/6)
   * Ex: new Fraction(20, 10).mod().equals(0) ? "is Integer"
   **/
  "mod": function(a, b) {
    if (a === void 0) {
      return newFraction(this["s"] * this["n"] % this["d"], C_ONE);
    }
    parse(a, b);
    if (C_ZERO === P["n"] * this["d"]) {
      throw DivisionByZero();
    }
    return newFraction(
      this["s"] * (P["d"] * this["n"]) % (P["n"] * this["d"]),
      P["d"] * this["d"]
    );
  },
  /**
   * Calculates the fractional gcd of two rational numbers
   *
   * Ex: new Fraction(5,8).gcd(3,7) => 1/56
   */
  "gcd": function(a, b) {
    parse(a, b);
    return newFraction(gcd2(P["n"], this["n"]) * gcd2(P["d"], this["d"]), P["d"] * this["d"]);
  },
  /**
   * Calculates the fractional lcm of two rational numbers
   *
   * Ex: new Fraction(5,8).lcm(3,7) => 15
   */
  "lcm": function(a, b) {
    parse(a, b);
    if (P["n"] === C_ZERO && this["n"] === C_ZERO) {
      return newFraction(C_ZERO, C_ONE);
    }
    return newFraction(P["n"] * this["n"], gcd2(P["n"], this["n"]) * gcd2(P["d"], this["d"]));
  },
  /**
   * Gets the inverse of the fraction, means numerator and denominator are exchanged
   *
   * Ex: new Fraction([-3, 4]).inverse() => -4 / 3
   **/
  "inverse": function() {
    return newFraction(this["s"] * this["d"], this["n"]);
  },
  /**
   * Calculates the fraction to some integer exponent
   *
   * Ex: new Fraction(-1,2).pow(-3) => -8
   */
  "pow": function(a, b) {
    parse(a, b);
    if (P["d"] === C_ONE) {
      if (P["s"] < C_ZERO) {
        return newFraction((this["s"] * this["d"]) ** P["n"], this["n"] ** P["n"]);
      } else {
        return newFraction((this["s"] * this["n"]) ** P["n"], this["d"] ** P["n"]);
      }
    }
    if (this["s"] < C_ZERO) return null;
    let N = factorize(this["n"]);
    let D = factorize(this["d"]);
    let n = C_ONE;
    let d = C_ONE;
    for (let k in N) {
      if (k === "1") continue;
      if (k === "0") {
        n = C_ZERO;
        break;
      }
      N[k] *= P["n"];
      if (N[k] % P["d"] === C_ZERO) {
        N[k] /= P["d"];
      } else return null;
      n *= BigInt(k) ** N[k];
    }
    for (let k in D) {
      if (k === "1") continue;
      D[k] *= P["n"];
      if (D[k] % P["d"] === C_ZERO) {
        D[k] /= P["d"];
      } else return null;
      d *= BigInt(k) ** D[k];
    }
    if (P["s"] < C_ZERO) {
      return newFraction(d, n);
    }
    return newFraction(n, d);
  },
  /**
   * Calculates the logarithm of a fraction to a given rational base
   *
   * Ex: new Fraction(27, 8).log(9, 4) => 3/2
   */
  "log": function(a, b) {
    parse(a, b);
    if (this["s"] <= C_ZERO || P["s"] <= C_ZERO) return null;
    const allPrimes = {};
    const baseFactors = factorize(P["n"]);
    const T1 = factorize(P["d"]);
    const numberFactors = factorize(this["n"]);
    const T2 = factorize(this["d"]);
    for (const prime in T1) {
      baseFactors[prime] = (baseFactors[prime] || C_ZERO) - T1[prime];
    }
    for (const prime in T2) {
      numberFactors[prime] = (numberFactors[prime] || C_ZERO) - T2[prime];
    }
    for (const prime in baseFactors) {
      if (prime === "1") continue;
      allPrimes[prime] = true;
    }
    for (const prime in numberFactors) {
      if (prime === "1") continue;
      allPrimes[prime] = true;
    }
    let retN = null;
    let retD = null;
    for (const prime in allPrimes) {
      const baseExponent = baseFactors[prime] || C_ZERO;
      const numberExponent = numberFactors[prime] || C_ZERO;
      if (baseExponent === C_ZERO) {
        if (numberExponent !== C_ZERO) {
          return null;
        }
        continue;
      }
      let curN = numberExponent;
      let curD = baseExponent;
      const gcdValue = gcd2(curN, curD);
      curN /= gcdValue;
      curD /= gcdValue;
      if (retN === null && retD === null) {
        retN = curN;
        retD = curD;
      } else if (curN * retD !== retN * curD) {
        return null;
      }
    }
    return retN !== null && retD !== null ? newFraction(retN, retD) : null;
  },
  /**
   * Check if two rational numbers are the same
   *
   * Ex: new Fraction(19.6).equals([98, 5]);
   **/
  "equals": function(a, b) {
    parse(a, b);
    return this["s"] * this["n"] * P["d"] === P["s"] * P["n"] * this["d"];
  },
  /**
   * Check if this rational number is less than another
   *
   * Ex: new Fraction(19.6).lt([98, 5]);
   **/
  "lt": function(a, b) {
    parse(a, b);
    return this["s"] * this["n"] * P["d"] < P["s"] * P["n"] * this["d"];
  },
  /**
   * Check if this rational number is less than or equal another
   *
   * Ex: new Fraction(19.6).lt([98, 5]);
   **/
  "lte": function(a, b) {
    parse(a, b);
    return this["s"] * this["n"] * P["d"] <= P["s"] * P["n"] * this["d"];
  },
  /**
   * Check if this rational number is greater than another
   *
   * Ex: new Fraction(19.6).lt([98, 5]);
   **/
  "gt": function(a, b) {
    parse(a, b);
    return this["s"] * this["n"] * P["d"] > P["s"] * P["n"] * this["d"];
  },
  /**
   * Check if this rational number is greater than or equal another
   *
   * Ex: new Fraction(19.6).lt([98, 5]);
   **/
  "gte": function(a, b) {
    parse(a, b);
    return this["s"] * this["n"] * P["d"] >= P["s"] * P["n"] * this["d"];
  },
  /**
   * Compare two rational numbers
   * < 0 iff this < that
   * > 0 iff this > that
   * = 0 iff this = that
   *
   * Ex: new Fraction(19.6).compare([98, 5]);
   **/
  "compare": function(a, b) {
    parse(a, b);
    let t = this["s"] * this["n"] * P["d"] - P["s"] * P["n"] * this["d"];
    return (C_ZERO < t) - (t < C_ZERO);
  },
  /**
   * Calculates the ceil of a rational number
   *
   * Ex: new Fraction('4.(3)').ceil() => (5 / 1)
   **/
  "ceil": function(places) {
    places = C_TEN ** BigInt(places || 0);
    return newFraction(
      trunc(this["s"] * places * this["n"] / this["d"]) + (places * this["n"] % this["d"] > C_ZERO && this["s"] >= C_ZERO ? C_ONE : C_ZERO),
      places
    );
  },
  /**
   * Calculates the floor of a rational number
   *
   * Ex: new Fraction('4.(3)').floor() => (4 / 1)
   **/
  "floor": function(places) {
    places = C_TEN ** BigInt(places || 0);
    return newFraction(
      trunc(this["s"] * places * this["n"] / this["d"]) - (places * this["n"] % this["d"] > C_ZERO && this["s"] < C_ZERO ? C_ONE : C_ZERO),
      places
    );
  },
  /**
   * Rounds a rational numbers
   *
   * Ex: new Fraction('4.(3)').round() => (4 / 1)
   **/
  "round": function(places) {
    places = C_TEN ** BigInt(places || 0);
    return newFraction(
      trunc(this["s"] * places * this["n"] / this["d"]) + this["s"] * ((this["s"] >= C_ZERO ? C_ONE : C_ZERO) + C_TWO * (places * this["n"] % this["d"]) > this["d"] ? C_ONE : C_ZERO),
      places
    );
  },
  /**
    * Rounds a rational number to a multiple of another rational number
    *
    * Ex: new Fraction('0.9').roundTo("1/8") => 7 / 8
    **/
  "roundTo": function(a, b) {
    parse(a, b);
    const n = this["n"] * P["d"];
    const d = this["d"] * P["n"];
    const r = n % d;
    let k = trunc(n / d);
    if (r + r >= d) {
      k++;
    }
    return newFraction(this["s"] * k * P["n"], P["d"]);
  },
  /**
   * Check if two rational numbers are divisible
   *
   * Ex: new Fraction(19.6).divisible(1.5);
   */
  "divisible": function(a, b) {
    parse(a, b);
    return !(!(P["n"] * this["d"]) || this["n"] * P["d"] % (P["n"] * this["d"]));
  },
  /**
   * Returns a decimal representation of the fraction
   *
   * Ex: new Fraction("100.'91823'").valueOf() => 100.91823918239183
   **/
  "valueOf": function() {
    return Number(this["s"] * this["n"]) / Number(this["d"]);
  },
  /**
   * Creates a string representation of a fraction with all digits
   *
   * Ex: new Fraction("100.'91823'").toString() => "100.(91823)"
   **/
  "toString": function(dec) {
    let N = this["n"];
    let D = this["d"];
    dec = dec || 15;
    let cycLen = cycleLen(N, D);
    let cycOff = cycleStart(N, D, cycLen);
    let str = this["s"] < C_ZERO ? "-" : "";
    str += trunc(N / D);
    N %= D;
    N *= C_TEN;
    if (N)
      str += ".";
    if (cycLen) {
      for (let i = cycOff; i--; ) {
        str += trunc(N / D);
        N %= D;
        N *= C_TEN;
      }
      str += "(";
      for (let i = cycLen; i--; ) {
        str += trunc(N / D);
        N %= D;
        N *= C_TEN;
      }
      str += ")";
    } else {
      for (let i = dec; N && i--; ) {
        str += trunc(N / D);
        N %= D;
        N *= C_TEN;
      }
    }
    return str;
  },
  /**
   * Returns a string-fraction representation of a Fraction object
   *
   * Ex: new Fraction("1.'3'").toFraction() => "4 1/3"
   **/
  "toFraction": function(showMixed) {
    let n = this["n"];
    let d = this["d"];
    let str = this["s"] < C_ZERO ? "-" : "";
    if (d === C_ONE) {
      str += n;
    } else {
      let whole = trunc(n / d);
      if (showMixed && whole > C_ZERO) {
        str += whole;
        str += " ";
        n %= d;
      }
      str += n;
      str += "/";
      str += d;
    }
    return str;
  },
  /**
   * Returns a latex representation of a Fraction object
   *
   * Ex: new Fraction("1.'3'").toLatex() => "\frac{4}{3}"
   **/
  "toLatex": function(showMixed) {
    let n = this["n"];
    let d = this["d"];
    let str = this["s"] < C_ZERO ? "-" : "";
    if (d === C_ONE) {
      str += n;
    } else {
      let whole = trunc(n / d);
      if (showMixed && whole > C_ZERO) {
        str += whole;
        n %= d;
      }
      str += "\\frac{";
      str += n;
      str += "}{";
      str += d;
      str += "}";
    }
    return str;
  },
  /**
   * Returns an array of continued fraction elements
   *
   * Ex: new Fraction("7/8").toContinued() => [0,1,7]
   */
  "toContinued": function() {
    let a = this["n"];
    let b = this["d"];
    let res = [];
    do {
      res.push(trunc(a / b));
      let t = a % b;
      a = b;
      b = t;
    } while (a !== C_ONE);
    return res;
  },
  "simplify": function(eps2) {
    const ieps = BigInt(1 / (eps2 || 1e-3) | 0);
    const thisABS = this["abs"]();
    const cont2 = thisABS["toContinued"]();
    for (let i = 1; i < cont2.length; i++) {
      let s = newFraction(cont2[i - 1], C_ONE);
      for (let k = i - 2; k >= 0; k--) {
        s = s["inverse"]()["add"](cont2[k]);
      }
      let t = s["sub"](thisABS);
      if (t["n"] * ieps < t["d"]) {
        return s["mul"](this["s"]);
      }
    }
    return this;
  }
};

// node_modules/convert-units/lib/esm/convert.js
var UnknownUnitError = class extends Error {
};
var OperationOrderError = class extends Error {
};
var IncompatibleUnitError = class extends Error {
};
var MeasureStructureError = class extends Error {
};
var UnknownMeasureError = class extends Error {
};
var Converter = class {
  constructor(measures, unitCache, value) {
    this.val = 0;
    this.destination = null;
    this.origin = null;
    if (typeof value === "number") {
      this.val = value;
    }
    this.measureData = measures;
    this.unitCache = unitCache;
  }
  /**
   * Lets the converter know the source unit abbreviation
   *
   * @throws OperationOrderError, UnknownUnitError
   */
  from(from) {
    if (this.destination != null)
      throw new OperationOrderError(".from must be called before .to");
    this.origin = this.getUnit(from);
    if (this.origin == null) {
      this.throwUnsupportedUnitError(from);
    }
    return this;
  }
  /**
   * Converts the unit and returns the value
   *
   * @throws OperationOrderError, UnknownUnitError, IncompatibleUnitError, MeasureStructureError
   */
  to(to3) {
    var _a, _b;
    if (this.origin == null)
      throw new Error(".to must be called after .from");
    this.destination = this.getUnit(to3);
    if (this.destination == null) {
      this.throwUnsupportedUnitError(to3);
    }
    const destination = this.destination;
    const origin = this.origin;
    if (origin.abbr === destination.abbr) {
      return this.val;
    }
    if (destination.measure != origin.measure) {
      throw new IncompatibleUnitError(`Cannot convert incompatible measures of ${destination.measure} and ${origin.measure}`);
    }
    let result = this.val * origin.unit.to_anchor;
    if (origin.unit.anchor_shift) {
      result -= origin.unit.anchor_shift;
    }
    if (origin.system != destination.system) {
      const measure7 = this.measureData[origin.measure];
      const anchors = measure7.anchors;
      if (anchors == null) {
        throw new MeasureStructureError(`Unable to convert units. Anchors are missing for "${origin.measure}" and "${destination.measure}" measures.`);
      }
      const anchor = anchors[origin.system];
      if (anchor == null) {
        throw new MeasureStructureError(`Unable to find anchor for "${origin.measure}" to "${destination.measure}". Please make sure it is defined.`);
      }
      const transform = (_a = anchor[destination.system]) === null || _a === void 0 ? void 0 : _a.transform;
      const ratio2 = (_b = anchor[destination.system]) === null || _b === void 0 ? void 0 : _b.ratio;
      if (typeof transform === "function") {
        result = transform(result);
      } else if (typeof ratio2 === "number") {
        result *= ratio2;
      } else {
        throw new MeasureStructureError("A system anchor needs to either have a defined ratio number or a transform function.");
      }
    }
    if (destination.unit.anchor_shift) {
      result += destination.unit.anchor_shift;
    }
    return result / destination.unit.to_anchor;
  }
  /**
   * Converts the unit to the best available unit.
   *
   * @throws OperationOrderError
   */
  toBest(options) {
    var _a, _b, _c;
    if (this.origin == null)
      throw new OperationOrderError(".toBest must be called after .from");
    const isNegative = this.val < 0;
    let exclude = [];
    let cutOffNumber = isNegative ? -1 : 1;
    let system = this.origin.system;
    if (typeof options === "object") {
      exclude = (_a = options.exclude) !== null && _a !== void 0 ? _a : [];
      cutOffNumber = (_b = options.cutOffNumber) !== null && _b !== void 0 ? _b : cutOffNumber;
      system = (_c = options.system) !== null && _c !== void 0 ? _c : this.origin.system;
    }
    let best = null;
    for (const possibility of this.possibilities()) {
      const unit = this.describe(possibility);
      const isIncluded = exclude.indexOf(possibility) === -1;
      if (isIncluded && unit.system === system) {
        const result = this.to(possibility);
        if (isNegative ? result > cutOffNumber : result < cutOffNumber) {
          continue;
        }
        if (best === null || (isNegative ? result <= cutOffNumber && result > best.val : result >= cutOffNumber && result < best.val)) {
          best = {
            val: result,
            unit: possibility,
            singular: unit.singular,
            plural: unit.plural
          };
        }
      }
    }
    if (best == null) {
      return {
        val: this.val,
        unit: this.origin.abbr,
        singular: this.origin.unit.name.singular,
        plural: this.origin.unit.name.plural
      };
    }
    return best;
  }
  /**
   * Finds the unit
   */
  getUnit(abbr) {
    var _a;
    return (_a = this.unitCache.get(abbr)) !== null && _a !== void 0 ? _a : null;
  }
  /**
   * Provides additional information about the unit
   *
   * @throws UnknownUnitError
   */
  describe(abbr) {
    const result = this.getUnit(abbr);
    if (result != null) {
      return this.describeUnit(result);
    }
    this.throwUnsupportedUnitError(abbr);
  }
  describeUnit(unit) {
    return {
      abbr: unit.abbr,
      measure: unit.measure,
      system: unit.system,
      singular: unit.unit.name.singular,
      plural: unit.unit.name.plural
    };
  }
  /**
   * Detailed list of all supported units
   *
   * If a measure is supplied the list will only contain
   * details about that measure. Otherwise the list will contain
   * details abaout all measures.
   *
   * However, if the measure doesn't exist, an empty array will be
   * returned
   *
   *
   */
  list(measureName) {
    const list = [];
    if (measureName == null) {
      for (const [name, measure7] of Object.entries(this.measureData)) {
        for (const [systemName, units] of Object.entries(measure7.systems)) {
          for (const [abbr, unit] of Object.entries(units)) {
            list.push(this.describeUnit({
              abbr,
              measure: name,
              system: systemName,
              unit
            }));
          }
        }
      }
    } else {
      if (!this.isMeasure(measureName))
        throw new UnknownMeasureError(`Meausure "${measureName}" not found.`);
      const measure7 = this.measureData[measureName];
      for (const [systemName, units] of Object.entries(measure7.systems)) {
        for (const [abbr, unit] of Object.entries(units)) {
          list.push(this.describeUnit({
            abbr,
            measure: measureName,
            system: systemName,
            unit
          }));
        }
      }
    }
    return list;
  }
  isMeasure(measureName) {
    return measureName in this.measureData;
  }
  throwUnsupportedUnitError(what) {
    let validUnits = [];
    for (const measure7 of Object.values(this.measureData)) {
      for (const systems of Object.values(measure7.systems)) {
        validUnits = validUnits.concat(Object.keys(systems));
      }
    }
    throw new UnknownUnitError(`Unsupported unit ${what}, use one of: ${validUnits.join(", ")}`);
  }
  /**
   * Returns the abbreviated measures that the value can be
   * converted to.
   */
  possibilities(forMeasure) {
    let possibilities = [];
    let list_measures = [];
    if (typeof forMeasure == "string" && this.isMeasure(forMeasure)) {
      list_measures.push(forMeasure);
    } else if (this.origin != null) {
      list_measures.push(this.origin.measure);
    } else {
      list_measures = Object.keys(this.measureData);
    }
    for (const measure7 of list_measures) {
      const systems = this.measureData[measure7].systems;
      for (const system of Object.values(systems)) {
        possibilities = [
          ...possibilities,
          ...Object.keys(system)
        ];
      }
    }
    return possibilities;
  }
  /**
   * Returns the abbreviated measures that the value can be
   * converted to.
   */
  measures() {
    return Object.keys(this.measureData);
  }
};
function buildUnitCache(measures) {
  const unitCache = /* @__PURE__ */ new Map();
  for (const [measureName, measure7] of Object.entries(measures)) {
    for (const [systemName, system] of Object.entries(measure7.systems)) {
      for (const [testAbbr, unit] of Object.entries(system)) {
        unitCache.set(testAbbr, {
          measure: measureName,
          system: systemName,
          abbr: testAbbr,
          unit
        });
      }
    }
  }
  return unitCache;
}
function configureMeasurements(measures) {
  if (typeof measures !== "object") {
    throw new TypeError("The measures argument needs to be an object");
  }
  const unitCache = buildUnitCache(measures);
  return (value) => new Converter(measures, unitCache, value);
}

// node_modules/convert-units/lib/esm/definitions/length.js
var metric = {
  nm: {
    name: {
      singular: "Nanometer",
      plural: "Nanometers"
    },
    to_anchor: 1e-9
  },
  \u03BCm: {
    name: {
      singular: "Micrometer",
      plural: "Micrometers"
    },
    to_anchor: 1e-6
  },
  mm: {
    name: {
      singular: "Millimeter",
      plural: "Millimeters"
    },
    to_anchor: 1e-3
  },
  cm: {
    name: {
      singular: "Centimeter",
      plural: "Centimeters"
    },
    to_anchor: 0.01
  },
  dm: {
    name: {
      singular: "Decimeter",
      plural: "Decimeters"
    },
    to_anchor: 0.1
  },
  m: {
    name: {
      singular: "Meter",
      plural: "Meters"
    },
    to_anchor: 1
  },
  km: {
    name: {
      singular: "Kilometer",
      plural: "Kilometers"
    },
    to_anchor: 1e3
  }
};
var imperial = {
  mil: {
    name: {
      singular: "Mil",
      plural: "Mils"
    },
    to_anchor: 1 / 12e3
  },
  in: {
    name: {
      singular: "Inch",
      plural: "Inches"
    },
    to_anchor: 1 / 12
  },
  yd: {
    name: {
      singular: "Yard",
      plural: "Yards"
    },
    to_anchor: 3
  },
  "ft-us": {
    name: {
      singular: "US Survey Foot",
      plural: "US Survey Feet"
    },
    to_anchor: 1.000002
  },
  ft: {
    name: {
      singular: "Foot",
      plural: "Feet"
    },
    to_anchor: 1
  },
  fathom: {
    name: {
      singular: "Fathom",
      plural: "Fathoms"
    },
    to_anchor: 6
  },
  mi: {
    name: {
      singular: "Mile",
      plural: "Miles"
    },
    to_anchor: 5280
  },
  nMi: {
    name: {
      singular: "Nautical Mile",
      plural: "Nautical Miles"
    },
    to_anchor: 6076.12
  }
};
var measure = {
  systems: {
    metric,
    imperial
  },
  anchors: {
    metric: {
      imperial: {
        ratio: 3.28084
      }
    },
    imperial: {
      metric: {
        ratio: 1 / 3.28084
      }
    }
  }
};
var length_default = measure;

// node_modules/convert-units/lib/esm/definitions/area.js
var metric2 = {
  nm2: {
    name: {
      singular: "Square Nanometer",
      plural: "Square Nanometers"
    },
    to_anchor: 1e-18
  },
  \u03BCm2: {
    name: {
      singular: "Square Micrometer",
      plural: "Square Micrometers"
    },
    to_anchor: 1e-12
  },
  mm2: {
    name: {
      singular: "Square Millimeter",
      plural: "Square Millimeters"
    },
    to_anchor: 1 / 1e6
  },
  cm2: {
    name: {
      singular: "Square Centimeter",
      plural: "Square Centimeters"
    },
    to_anchor: 1 / 1e4
  },
  dm2: {
    name: {
      singular: "Square Decimeter",
      plural: "Square Decimeters"
    },
    to_anchor: 1 / 100
  },
  m2: {
    name: {
      singular: "Square Meter",
      plural: "Square Meters"
    },
    to_anchor: 1
  },
  a: {
    name: {
      singular: "Are",
      plural: "Ares"
    },
    to_anchor: 100
  },
  ha: {
    name: {
      singular: "Hectare",
      plural: "Hectares"
    },
    to_anchor: 1e4
  },
  km2: {
    name: {
      singular: "Square Kilometer",
      plural: "Square Kilometers"
    },
    to_anchor: 1e6
  }
};
var imperial2 = {
  in2: {
    name: {
      singular: "Square Inch",
      plural: "Square Inches"
    },
    to_anchor: 1 / 144
  },
  yd2: {
    name: {
      singular: "Square Yard",
      plural: "Square Yards"
    },
    to_anchor: 9
  },
  ft2: {
    name: {
      singular: "Square Foot",
      plural: "Square Feet"
    },
    to_anchor: 1
  },
  ac: {
    name: {
      singular: "Acre",
      plural: "Acres"
    },
    to_anchor: 43560
  },
  mi2: {
    name: {
      singular: "Square Mile",
      plural: "Square Miles"
    },
    to_anchor: 27878400
  }
};
var measure2 = {
  systems: {
    metric: metric2,
    imperial: imperial2
  },
  anchors: {
    metric: {
      imperial: {
        ratio: 10.7639
      }
    },
    imperial: {
      metric: {
        ratio: 1 / 10.7639
      }
    }
  }
};
var area_default = measure2;

// node_modules/convert-units/lib/esm/definitions/mass.js
var metric3 = {
  mcg: {
    name: {
      singular: "Microgram",
      plural: "Micrograms"
    },
    to_anchor: 1 / 1e6
  },
  mg: {
    name: {
      singular: "Milligram",
      plural: "Milligrams"
    },
    to_anchor: 1 / 1e3
  },
  g: {
    name: {
      singular: "Gram",
      plural: "Grams"
    },
    to_anchor: 1
  },
  kg: {
    name: {
      singular: "Kilogram",
      plural: "Kilograms"
    },
    to_anchor: 1e3
  },
  mt: {
    name: {
      singular: "Metric Tonne",
      plural: "Metric Tonnes"
    },
    to_anchor: 1e6
  }
};
var imperial3 = {
  oz: {
    name: {
      singular: "Ounce",
      plural: "Ounces"
    },
    to_anchor: 1 / 16
  },
  lb: {
    name: {
      singular: "Pound",
      plural: "Pounds"
    },
    to_anchor: 1
  },
  st: {
    name: {
      singular: "Stone",
      plural: "Stones"
    },
    to_anchor: 14
  },
  t: {
    name: {
      singular: "Ton",
      plural: "Tons"
    },
    to_anchor: 2e3
  }
};
var measure3 = {
  systems: {
    metric: metric3,
    imperial: imperial3
  },
  anchors: {
    metric: {
      imperial: {
        ratio: 1 / 453.59237
      }
    },
    imperial: {
      metric: {
        ratio: 453.59237
      }
    }
  }
};
var mass_default = measure3;

// node_modules/convert-units/lib/esm/definitions/volume.js
var metric4 = {
  mm3: {
    name: {
      singular: "Cubic Millimeter",
      plural: "Cubic Millimeters"
    },
    to_anchor: 1 / 1e6
  },
  cm3: {
    name: {
      singular: "Cubic Centimeter",
      plural: "Cubic Centimeters"
    },
    to_anchor: 1 / 1e3
  },
  dm3: {
    name: {
      singular: "Cubic Decimeter",
      plural: "Cubic Decimeters"
    },
    to_anchor: 1
  },
  ml: {
    name: {
      singular: "Millilitre",
      plural: "Millilitres"
    },
    to_anchor: 1 / 1e3
  },
  cl: {
    name: {
      singular: "Centilitre",
      plural: "Centilitres"
    },
    to_anchor: 1 / 100
  },
  dl: {
    name: {
      singular: "Decilitre",
      plural: "Decilitres"
    },
    to_anchor: 1 / 10
  },
  l: {
    name: {
      singular: "Litre",
      plural: "Litres"
    },
    to_anchor: 1
  },
  kl: {
    name: {
      singular: "Kilolitre",
      plural: "Kilolitres"
    },
    to_anchor: 1e3
  },
  Ml: {
    name: {
      singular: "Megalitre",
      plural: "Megalitres"
    },
    to_anchor: 1e6
  },
  Gl: {
    name: {
      singular: "Gigalitre",
      plural: "Gigalitres"
    },
    to_anchor: 1e9
  },
  m3: {
    name: {
      singular: "Cubic meter",
      plural: "Cubic meters"
    },
    to_anchor: 1e3
  },
  km3: {
    name: {
      singular: "Cubic kilometer",
      plural: "Cubic kilometers"
    },
    to_anchor: 1e12
  },
  // Swedish units
  krm: {
    name: {
      singular: "Kryddm\xE5tt",
      plural: "Kryddm\xE5tt"
    },
    to_anchor: 1 / 1e3
  },
  tsk: {
    name: {
      singular: "Tesked",
      plural: "Teskedar"
    },
    to_anchor: 5 / 1e3
  },
  msk: {
    name: {
      singular: "Matsked",
      plural: "Matskedar"
    },
    to_anchor: 15 / 1e3
  },
  kkp: {
    name: {
      singular: "Kaffekopp",
      plural: "Kaffekoppar"
    },
    to_anchor: 150 / 1e3
  },
  glas: {
    name: {
      singular: "Glas",
      plural: "Glas"
    },
    to_anchor: 200 / 1e3
  },
  kanna: {
    name: {
      singular: "Kanna",
      plural: "Kannor"
    },
    to_anchor: 2.617
  }
};
var imperial4 = {
  tsp: {
    name: {
      singular: "Teaspoon",
      plural: "Teaspoons"
    },
    to_anchor: 1 / 6
  },
  Tbs: {
    name: {
      singular: "Tablespoon",
      plural: "Tablespoons"
    },
    to_anchor: 1 / 2
  },
  in3: {
    name: {
      singular: "Cubic inch",
      plural: "Cubic inches"
    },
    to_anchor: 0.55411
  },
  "fl-oz": {
    name: {
      singular: "Fluid Ounce",
      plural: "Fluid Ounces"
    },
    to_anchor: 1
  },
  cup: {
    name: {
      singular: "Cup",
      plural: "Cups"
    },
    to_anchor: 8
  },
  pnt: {
    name: {
      singular: "Pint",
      plural: "Pints"
    },
    to_anchor: 16
  },
  qt: {
    name: {
      singular: "Quart",
      plural: "Quarts"
    },
    to_anchor: 32
  },
  gal: {
    name: {
      singular: "Gallon",
      plural: "Gallons"
    },
    to_anchor: 128
  },
  ft3: {
    name: {
      singular: "Cubic foot",
      plural: "Cubic feet"
    },
    to_anchor: 957.506
  },
  yd3: {
    name: {
      singular: "Cubic yard",
      plural: "Cubic yards"
    },
    to_anchor: 25852.7
  }
};
var measure4 = {
  systems: {
    metric: metric4,
    imperial: imperial4
  },
  anchors: {
    metric: {
      imperial: {
        ratio: 33.8140226
      }
    },
    imperial: {
      metric: {
        ratio: 1 / 33.8140226
      }
    }
  }
};
var volume_default = measure4;

// node_modules/convert-units/lib/esm/definitions/time.js
var daysInYear = 365.25;
var SI = {
  ns: {
    name: {
      singular: "Nanosecond",
      plural: "Nanoseconds"
    },
    to_anchor: 1 / 1e9
  },
  mu: {
    name: {
      singular: "Microsecond",
      plural: "Microseconds"
    },
    to_anchor: 1 / 1e6
  },
  ms: {
    name: {
      singular: "Millisecond",
      plural: "Milliseconds"
    },
    to_anchor: 1 / 1e3
  },
  s: {
    name: {
      singular: "Second",
      plural: "Seconds"
    },
    to_anchor: 1
  },
  min: {
    name: {
      singular: "Minute",
      plural: "Minutes"
    },
    to_anchor: 60
  },
  h: {
    name: {
      singular: "Hour",
      plural: "Hours"
    },
    to_anchor: 60 * 60
  },
  d: {
    name: {
      singular: "Day",
      plural: "Days"
    },
    to_anchor: 60 * 60 * 24
  },
  week: {
    name: {
      singular: "Week",
      plural: "Weeks"
    },
    to_anchor: 60 * 60 * 24 * 7
  },
  month: {
    name: {
      singular: "Month",
      plural: "Months"
    },
    to_anchor: 60 * 60 * 24 * daysInYear / 12
  },
  year: {
    name: {
      singular: "Year",
      plural: "Years"
    },
    to_anchor: 60 * 60 * 24 * daysInYear
  }
};
var measure5 = {
  systems: {
    SI
  }
};
var time_default = measure5;

// node_modules/convert-units/lib/esm/definitions/angle.js
var SI2 = {
  rad: {
    name: {
      singular: "radian",
      plural: "radians"
    },
    to_anchor: 180 / Math.PI
  },
  deg: {
    name: {
      singular: "degree",
      plural: "degrees"
    },
    to_anchor: 1
  },
  grad: {
    name: {
      singular: "gradian",
      plural: "gradians"
    },
    to_anchor: 9 / 10
  },
  arcmin: {
    name: {
      singular: "arcminute",
      plural: "arcminutes"
    },
    to_anchor: 1 / 60
  },
  arcsec: {
    name: {
      singular: "arcsecond",
      plural: "arcseconds"
    },
    to_anchor: 1 / 3600
  }
};
var measure6 = {
  systems: {
    SI: SI2
  }
};
var angle_default = measure6;

// src/utils/math-solver.js
var INUMBER = "INUMBER";
var IOP1 = "IOP1";
var IOP2 = "IOP2";
var IOP3 = "IOP3";
var IVAR = "IVAR";
var IVARNAME = "IVARNAME";
var IFUNCALL = "IFUNCALL";
var IFUNDEF = "IFUNDEF";
var IEXPR = "IEXPR";
var IEXPREVAL = "IEXPREVAL";
var IMEMBER = "IMEMBER";
var IENDSTATEMENT = "IENDSTATEMENT";
var IARRAY = "IARRAY";
function Instruction(type, value) {
  this.type = type;
  this.value = value !== void 0 && value !== null ? value : 0;
}
Instruction.prototype.toString = function() {
  switch (this.type) {
    case INUMBER:
    case IOP1:
    case IOP2:
    case IOP3:
    case IVAR:
    case IVARNAME:
    case IENDSTATEMENT:
      return this.value;
    case IFUNCALL:
      return "CALL " + this.value;
    case IFUNDEF:
      return "DEF " + this.value;
    case IARRAY:
      return "ARRAY " + this.value;
    case IMEMBER:
      return "." + this.value;
    default:
      return "Invalid Instruction";
  }
};
function unaryInstruction(value) {
  return new Instruction(IOP1, value);
}
function binaryInstruction(value) {
  return new Instruction(IOP2, value);
}
function ternaryInstruction(value) {
  return new Instruction(IOP3, value);
}
function simplify(tokens, unaryOps, binaryOps, ternaryOps, values, functions) {
  var stack = [];
  function fragment(tokens2, value2, constant, callable) {
    return {
      tokens: tokens2,
      value: value2,
      constant,
      callable
    };
  }
  function popArgs(count) {
    var args2 = [];
    while (count-- > 0) {
      args2.unshift(stack.pop());
    }
    return args2;
  }
  function combine(parts2, instruction) {
    var result = [];
    parts2.forEach(function(part) {
      result.push.apply(result, part.tokens);
    });
    if (instruction) {
      result.push(instruction);
    }
    return result;
  }
  function allConstant(parts2) {
    return parts2.every(function(part) {
      return part.constant;
    });
  }
  for (var i = 0; i < tokens.length; i++) {
    var item = tokens[i];
    var type = item.type;
    var f, parts, value;
    if (type === INUMBER) {
      stack.push(fragment([item], item.value, true));
    } else if (type === IVARNAME) {
      stack.push(fragment([item], void 0, false));
    } else if (type === IVAR) {
      if (functions && item.value in functions) {
        value = functions[item.value];
        stack.push(fragment([item], void 0, false, value));
      } else if (Object.prototype.hasOwnProperty.call(values, item.value)) {
        value = values[item.value];
        if (typeof value === "function") {
          stack.push(fragment([item], void 0, false, value));
        } else {
          stack.push(fragment(
            [new Instruction(INUMBER, value)],
            value,
            true
          ));
        }
      } else {
        stack.push(fragment([item], void 0, false));
      }
    } else if (type === IOP1) {
      parts = popArgs(1);
      f = unaryOps[item.value];
      if (parts[0].constant) {
        value = f(parts[0].value);
        stack.push(fragment(
          [new Instruction(INUMBER, value)],
          value,
          true
        ));
      } else {
        stack.push(fragment(
          combine(parts, item),
          void 0,
          false
        ));
      }
    } else if (type === IOP2) {
      parts = popArgs(2);
      f = binaryOps[item.value];
      if (allConstant(parts) && f) {
        value = f(parts[0].value, parts[1].value);
        stack.push(fragment(
          [new Instruction(INUMBER, value)],
          value,
          true
        ));
      } else {
        stack.push(fragment(
          combine(parts, item),
          void 0,
          false
        ));
      }
    } else if (type === IOP3) {
      parts = popArgs(3);
      f = ternaryOps[item.value];
      if (allConstant(parts)) {
        if (item.value === "?") {
          value = parts[0].value ? parts[1].value : parts[2].value;
        } else {
          value = f(
            parts[0].value,
            parts[1].value,
            parts[2].value
          );
        }
        stack.push(fragment(
          [new Instruction(INUMBER, value)],
          value,
          true
        ));
      } else {
        stack.push(fragment(
          combine(parts, item),
          void 0,
          false
        ));
      }
    } else if (type === IFUNCALL) {
      parts = popArgs(item.value + 1);
      var fn = parts[0];
      var args = parts.slice(1);
      if (fn.callable && allConstant(args)) {
        value = fn.callable.apply(
          void 0,
          args.map(function(arg) {
            return arg.value;
          })
        );
        stack.push(fragment(
          [new Instruction(INUMBER, value)],
          value,
          true
        ));
      } else {
        stack.push(fragment(
          combine(parts, item),
          void 0,
          false
        ));
      }
    } else if (type === IARRAY) {
      parts = popArgs(item.value);
      if (allConstant(parts)) {
        value = parts.map(function(part) {
          return part.value;
        });
        stack.push(fragment(
          [new Instruction(INUMBER, value)],
          value,
          true
        ));
      } else {
        stack.push(fragment(
          combine(parts, item),
          void 0,
          false
        ));
      }
    } else if (type === IMEMBER) {
      parts = popArgs(1);
      if (parts[0].constant) {
        value = parts[0].value[item.value];
        stack.push(fragment(
          [new Instruction(INUMBER, value)],
          value,
          true,
          typeof value === "function" ? value : void 0
        ));
      } else {
        stack.push(fragment(
          combine(parts, item),
          void 0,
          false
        ));
      }
    } else if (type === IEXPR) {
      var nested = simplify(
        item.value,
        unaryOps,
        binaryOps,
        ternaryOps,
        values,
        functions
      );
      stack.push(fragment(
        [new Instruction(IEXPR, nested)],
        void 0,
        false
      ));
    } else {
      stack.push(fragment([item], void 0, false));
    }
  }
  return combine(stack);
}
function substitute(tokens, variable, expr) {
  var newexpression = [];
  for (var i = 0; i < tokens.length; i++) {
    var item = tokens[i];
    var type = item.type;
    if (type === IVAR && item.value === variable) {
      for (var j = 0; j < expr.tokens.length; j++) {
        var expritem = expr.tokens[j];
        var replitem;
        if (expritem.type === IOP1) {
          replitem = unaryInstruction(expritem.value);
        } else if (expritem.type === IOP2) {
          replitem = binaryInstruction(expritem.value);
        } else if (expritem.type === IOP3) {
          replitem = ternaryInstruction(expritem.value);
        } else {
          replitem = new Instruction(expritem.type, expritem.value);
        }
        newexpression.push(replitem);
      }
    } else if (type === IEXPR) {
      newexpression.push(new Instruction(IEXPR, substitute(item.value, variable, expr)));
    } else {
      newexpression.push(item);
    }
  }
  return newexpression;
}
function evaluate(tokens, expr, values) {
  var nstack = [];
  var n1, n2, n3;
  var f, args, argCount;
  if (isExpressionEvaluator(tokens)) {
    return resolveExpression(tokens, values);
  }
  var numTokens = tokens.length;
  for (var i = 0; i < numTokens; i++) {
    var item = tokens[i];
    var type = item.type;
    if (type === INUMBER || type === IVARNAME) {
      nstack.push(item.value);
    } else if (type === IOP2) {
      n2 = nstack.pop();
      n1 = nstack.pop();
      if (item.value === "and") {
        nstack.push(n1 ? !!evaluate(n2, expr, values) : false);
      } else if (item.value === "or") {
        nstack.push(n1 ? true : !!evaluate(n2, expr, values));
      } else if (item.value === "=") {
        f = expr.binaryOps[item.value];
        nstack.push(f(n1, evaluate(n2, expr, values), values));
      } else {
        f = expr.binaryOps[item.value];
        nstack.push(f(resolveExpression(n1, values), resolveExpression(n2, values)));
      }
    } else if (type === IOP3) {
      n3 = nstack.pop();
      n2 = nstack.pop();
      n1 = nstack.pop();
      if (item.value === "?") {
        nstack.push(evaluate(n1 ? n2 : n3, expr, values));
      } else {
        f = expr.ternaryOps[item.value];
        nstack.push(f(resolveExpression(n1, values), resolveExpression(n2, values), resolveExpression(n3, values)));
      }
    } else if (type === IVAR) {
      if (item.value in expr.functions) {
        nstack.push(expr.functions[item.value]);
      } else if (item.value in expr.unaryOps && expr.parser.isOperatorEnabled(item.value)) {
        nstack.push(expr.unaryOps[item.value]);
      } else {
        var v = values[item.value];
        if (v !== void 0) {
          nstack.push(v);
        } else {
          throw new Error("undefined variable: " + item.value);
        }
      }
    } else if (type === IOP1) {
      n1 = nstack.pop();
      f = expr.unaryOps[item.value];
      nstack.push(f(resolveExpression(n1, values)));
    } else if (type === IFUNCALL) {
      argCount = item.value;
      args = [];
      while (argCount-- > 0) {
        args.unshift(resolveExpression(nstack.pop(), values));
      }
      f = nstack.pop();
      if (f.apply && f.call) {
        nstack.push(f.apply(void 0, args));
      } else {
        throw new Error(f + " is not a function");
      }
    } else if (type === IFUNDEF) {
      nstack.push((function() {
        var n22 = nstack.pop();
        var args2 = [];
        var argCount2 = item.value;
        while (argCount2-- > 0) {
          args2.unshift(nstack.pop());
        }
        var n12 = nstack.pop();
        var f2 = function() {
          var scope = Object.assign({}, values);
          for (var i2 = 0, len = args2.length; i2 < len; i2++) {
            scope[args2[i2]] = arguments[i2];
          }
          return evaluate(n22, expr, scope);
        };
        Object.defineProperty(f2, "name", {
          value: n12,
          writable: false
        });
        values[n12] = f2;
        return f2;
      })());
    } else if (type === IEXPR) {
      nstack.push(createExpressionEvaluator(item, expr));
    } else if (type === IEXPREVAL) {
      nstack.push(item);
    } else if (type === IMEMBER) {
      n1 = nstack.pop();
      nstack.push(n1[item.value]);
    } else if (type === IENDSTATEMENT) {
      nstack.pop();
    } else if (type === IARRAY) {
      argCount = item.value;
      args = [];
      while (argCount-- > 0) {
        args.unshift(nstack.pop());
      }
      nstack.push(args);
    } else {
      throw new Error("invalid Expression");
    }
  }
  if (nstack.length > 1) {
    throw new Error("invalid Expression (parity)");
  }
  return nstack[0] === 0 ? 0 : resolveExpression(nstack[0], values);
}
function createExpressionEvaluator(token, expr, values) {
  if (isExpressionEvaluator(token)) return token;
  return {
    type: IEXPREVAL,
    value: function(scope) {
      return evaluate(token.value, expr, scope);
    }
  };
}
function isExpressionEvaluator(n) {
  return n && n.type === IEXPREVAL;
}
function resolveExpression(n, values) {
  return isExpressionEvaluator(n) ? n.value(values) : n;
}
function expressionToString(tokens, toJS) {
  var nstack = [];
  var n1, n2, n3;
  var f, args, argCount;
  for (var i = 0; i < tokens.length; i++) {
    var item = tokens[i];
    var type = item.type;
    if (type === INUMBER) {
      if (typeof item.value === "number" && item.value < 0) {
        nstack.push("(" + item.value + ")");
      } else if (Array.isArray(item.value)) {
        nstack.push("[" + item.value.map(escapeValue).join(", ") + "]");
      } else {
        nstack.push(escapeValue(item.value));
      }
    } else if (type === IOP2) {
      n2 = nstack.pop();
      n1 = nstack.pop();
      f = item.value;
      if (toJS) {
        if (f === "^") {
          nstack.push("Math.pow(" + n1 + ", " + n2 + ")");
        } else if (f === "and") {
          nstack.push("(!!" + n1 + " && !!" + n2 + ")");
        } else if (f === "or") {
          nstack.push("(!!" + n1 + " || !!" + n2 + ")");
        } else if (f === "||") {
          nstack.push("(function(a,b){ return Array.isArray(a) && Array.isArray(b) ? a.concat(b) : String(a) + String(b); }((" + n1 + "),(" + n2 + ")))");
        } else if (f === "==") {
          nstack.push("(" + n1 + " === " + n2 + ")");
        } else if (f === "!=") {
          nstack.push("(" + n1 + " !== " + n2 + ")");
        } else if (f === "[") {
          nstack.push(n1 + "[(" + n2 + ") | 0]");
        } else {
          nstack.push("(" + n1 + " " + f + " " + n2 + ")");
        }
      } else {
        if (f === "[") {
          nstack.push(n1 + "[" + n2 + "]");
        } else {
          nstack.push("(" + n1 + " " + f + " " + n2 + ")");
        }
      }
    } else if (type === IOP3) {
      n3 = nstack.pop();
      n2 = nstack.pop();
      n1 = nstack.pop();
      f = item.value;
      if (f === "?") {
        nstack.push("(" + n1 + " ? " + n2 + " : " + n3 + ")");
      } else {
        throw new Error("invalid Expression");
      }
    } else if (type === IVAR || type === IVARNAME) {
      nstack.push(item.value);
    } else if (type === IOP1) {
      n1 = nstack.pop();
      f = item.value;
      if (f === "-" || f === "+") {
        nstack.push("(" + f + n1 + ")");
      } else if (toJS) {
        if (f === "not") {
          nstack.push("(!" + n1 + ")");
        } else if (f === "!") {
          nstack.push("fac(" + n1 + ")");
        } else {
          nstack.push(f + "(" + n1 + ")");
        }
      } else if (f === "!") {
        nstack.push("(" + n1 + "!)");
      } else {
        nstack.push("(" + f + " " + n1 + ")");
      }
    } else if (type === IFUNCALL) {
      argCount = item.value;
      args = [];
      while (argCount-- > 0) {
        args.unshift(nstack.pop());
      }
      f = nstack.pop();
      nstack.push(f + "(" + args.join(", ") + ")");
    } else if (type === IFUNDEF) {
      n2 = nstack.pop();
      argCount = item.value;
      args = [];
      while (argCount-- > 0) {
        args.unshift(nstack.pop());
      }
      n1 = nstack.pop();
      if (toJS) {
        nstack.push("(" + n1 + " = function(" + args.join(", ") + ") { return " + n2 + " })");
      } else {
        nstack.push("(" + n1 + "(" + args.join(", ") + ") = " + n2 + ")");
      }
    } else if (type === IMEMBER) {
      n1 = nstack.pop();
      nstack.push(n1 + "." + item.value);
    } else if (type === IARRAY) {
      argCount = item.value;
      args = [];
      while (argCount-- > 0) {
        args.unshift(nstack.pop());
      }
      nstack.push("[" + args.join(", ") + "]");
    } else if (type === IEXPR) {
      nstack.push("(" + expressionToString(item.value, toJS) + ")");
    } else if (type === IENDSTATEMENT) ;
    else {
      throw new Error("invalid Expression");
    }
  }
  if (nstack.length > 1) {
    if (toJS) {
      nstack = [nstack.join(",")];
    } else {
      nstack = [nstack.join(";")];
    }
  }
  return String(nstack[0]);
}
function escapeValue(v) {
  if (typeof v === "string") {
    return JSON.stringify(v).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  }
  return v;
}
function contains(array, obj) {
  for (var i = 0; i < array.length; i++) {
    if (array[i] === obj) {
      return true;
    }
  }
  return false;
}
function getSymbols(tokens, symbols, options) {
  options = options || {};
  var withMembers = !!options.withMembers;
  var prevVar = null;
  for (var i = 0; i < tokens.length; i++) {
    var item = tokens[i];
    if (item.type === IVAR || item.type === IVARNAME) {
      if (!withMembers && !contains(symbols, item.value)) {
        symbols.push(item.value);
      } else if (prevVar !== null) {
        if (!contains(symbols, prevVar)) {
          symbols.push(prevVar);
        }
        prevVar = item.value;
      } else {
        prevVar = item.value;
      }
    } else if (item.type === IMEMBER && withMembers && prevVar !== null) {
      prevVar += "." + item.value;
    } else if (item.type === IEXPR) {
      getSymbols(item.value, symbols, options);
    } else if (prevVar !== null) {
      if (!contains(symbols, prevVar)) {
        symbols.push(prevVar);
      }
      prevVar = null;
    }
  }
  if (prevVar !== null && !contains(symbols, prevVar)) {
    symbols.push(prevVar);
  }
}
function Expression(tokens, parser2) {
  this.tokens = tokens;
  this.parser = parser2;
  this.unaryOps = parser2.unaryOps;
  this.binaryOps = parser2.binaryOps;
  this.ternaryOps = parser2.ternaryOps;
  this.functions = parser2.functions;
}
Expression.prototype.simplify = function(values) {
  values = values || {};
  return new Expression(simplify(this.tokens, this.unaryOps, this.binaryOps, this.ternaryOps, values, this.functions), this.parser);
};
Expression.prototype.substitute = function(variable, expr) {
  if (!(expr instanceof Expression)) {
    expr = this.parser.parse(String(expr));
  }
  return new Expression(substitute(this.tokens, variable, expr), this.parser);
};
Expression.prototype.evaluate = function(values) {
  values = values || {};
  return evaluate(this.tokens, this, values);
};
Expression.prototype.toString = function() {
  return expressionToString(this.tokens, false);
};
Expression.prototype.symbols = function(options) {
  options = options || {};
  var vars = [];
  getSymbols(this.tokens, vars, options);
  return vars;
};
Expression.prototype.variables = function(options) {
  options = options || {};
  var vars = [];
  getSymbols(this.tokens, vars, options);
  var functions = this.functions;
  return vars.filter(function(name) {
    return !(name in functions);
  });
};
Expression.prototype.toJSFunction = function(param, variables) {
  var expr = this;
  var f = new Function(param, "with(this.functions) with (this.ternaryOps) with (this.binaryOps) with (this.unaryOps) { return " + expressionToString(this.simplify(variables).tokens, true) + "; }");
  return function() {
    return f.apply(expr, arguments);
  };
};
var TEOF = "TEOF";
var TOP = "TOP";
var TNUMBER = "TNUMBER";
var TSTRING = "TSTRING";
var TPAREN = "TPAREN";
var TBRACKET = "TBRACKET";
var TCOMMA = "TCOMMA";
var TNAME = "TNAME";
var TSEMICOLON = "TSEMICOLON";
function Token(type, value, index) {
  this.type = type;
  this.value = value;
  this.index = index;
}
Token.prototype.toString = function() {
  return this.type + ": " + this.value;
};
function TokenStream(parser2, expression) {
  this.pos = 0;
  this.current = null;
  this.unaryOps = parser2.unaryOps;
  this.binaryOps = parser2.binaryOps;
  this.ternaryOps = parser2.ternaryOps;
  this.consts = parser2.consts;
  this.expression = expression;
  this.savedPosition = 0;
  this.savedCurrent = null;
  this.options = parser2.options;
  this.parser = parser2;
}
TokenStream.prototype.newToken = function(type, value, pos) {
  return new Token(type, value, pos != null ? pos : this.pos);
};
TokenStream.prototype.save = function() {
  this.savedPosition = this.pos;
  this.savedCurrent = this.current;
};
TokenStream.prototype.restore = function() {
  this.pos = this.savedPosition;
  this.current = this.savedCurrent;
};
TokenStream.prototype.next = function() {
  if (this.pos >= this.expression.length) {
    return this.newToken(TEOF, "EOF");
  }
  if (this.isWhitespace() || this.isComment()) {
    return this.next();
  } else if (this.isRadixInteger() || this.isNumber() || this.isOperator() || this.isString() || this.isParen() || this.isBracket() || this.isComma() || this.isSemicolon() || this.isNamedOp() || this.isConst() || this.isName()) {
    return this.current;
  } else {
    this.parseError('Unknown character "' + this.expression.charAt(this.pos) + '"');
  }
};
TokenStream.prototype.isString = function() {
  var r = false;
  var startPos = this.pos;
  var quote = this.expression.charAt(startPos);
  if (quote === "'" || quote === '"') {
    var index = this.expression.indexOf(quote, startPos + 1);
    while (index >= 0 && this.pos < this.expression.length) {
      this.pos = index + 1;
      if (this.expression.charAt(index - 1) !== "\\") {
        var rawString = this.expression.substring(startPos + 1, index);
        this.current = this.newToken(TSTRING, this.unescape(rawString), startPos);
        r = true;
        break;
      }
      index = this.expression.indexOf(quote, index + 1);
    }
  }
  return r;
};
TokenStream.prototype.isParen = function() {
  var c = this.expression.charAt(this.pos);
  if (c === "(" || c === ")") {
    this.current = this.newToken(TPAREN, c);
    this.pos++;
    return true;
  }
  return false;
};
TokenStream.prototype.isBracket = function() {
  var c = this.expression.charAt(this.pos);
  if ((c === "[" || c === "]") && this.isOperatorEnabled("[")) {
    this.current = this.newToken(TBRACKET, c);
    this.pos++;
    return true;
  }
  return false;
};
TokenStream.prototype.isComma = function() {
  var c = this.expression.charAt(this.pos);
  if (c === ",") {
    this.current = this.newToken(TCOMMA, ",");
    this.pos++;
    return true;
  }
  return false;
};
TokenStream.prototype.isSemicolon = function() {
  var c = this.expression.charAt(this.pos);
  if (c === ";") {
    this.current = this.newToken(TSEMICOLON, ";");
    this.pos++;
    return true;
  }
  return false;
};
TokenStream.prototype.isConst = function() {
  var startPos = this.pos;
  var i = startPos;
  for (; i < this.expression.length; i++) {
    var c = this.expression.charAt(i);
    if (c.toUpperCase() === c.toLowerCase()) {
      if (i === this.pos || c !== "_" && c !== "." && (c < "0" || c > "9")) {
        break;
      }
    }
  }
  if (i > startPos) {
    var str = this.expression.substring(startPos, i);
    if (str in this.consts) {
      this.current = this.newToken(TNUMBER, this.consts[str]);
      this.pos += str.length;
      return true;
    }
  }
  return false;
};
TokenStream.prototype.isNamedOp = function() {
  var startPos = this.pos;
  var i = startPos;
  for (; i < this.expression.length; i++) {
    var c = this.expression.charAt(i);
    if (c.toUpperCase() === c.toLowerCase()) {
      if (i === this.pos || c !== "_" && (c < "0" || c > "9")) {
        break;
      }
    }
  }
  if (i > startPos) {
    var str = this.expression.substring(startPos, i);
    if (this.isOperatorEnabled(str) && (str in this.binaryOps || str in this.unaryOps || str in this.ternaryOps)) {
      this.current = this.newToken(TOP, str);
      this.pos += str.length;
      return true;
    }
  }
  return false;
};
TokenStream.prototype.isName = function() {
  var startPos = this.pos;
  var i = startPos;
  var hasLetter = false;
  for (; i < this.expression.length; i++) {
    var c = this.expression.charAt(i);
    if (c.toUpperCase() === c.toLowerCase()) {
      if (i === this.pos && (c === "$" || c === "_")) {
        if (c === "_") {
          hasLetter = true;
        }
        continue;
      } else if (i === this.pos || !hasLetter || c !== "_" && (c < "0" || c > "9")) {
        break;
      }
    } else {
      hasLetter = true;
    }
  }
  if (hasLetter) {
    var str = this.expression.substring(startPos, i);
    this.current = this.newToken(TNAME, str);
    this.pos += str.length;
    return true;
  }
  return false;
};
TokenStream.prototype.isWhitespace = function() {
  var r = false;
  var c = this.expression.charAt(this.pos);
  while (c === " " || c === "	" || c === "\n" || c === "\r") {
    r = true;
    this.pos++;
    if (this.pos >= this.expression.length) {
      break;
    }
    c = this.expression.charAt(this.pos);
  }
  return r;
};
var codePointPattern = /^[0-9a-f]{4}$/i;
TokenStream.prototype.unescape = function(v) {
  var index = v.indexOf("\\");
  if (index < 0) {
    return v;
  }
  var buffer = v.substring(0, index);
  while (index >= 0) {
    var c = v.charAt(++index);
    switch (c) {
      case "'":
        buffer += "'";
        break;
      case '"':
        buffer += '"';
        break;
      case "\\":
        buffer += "\\";
        break;
      case "/":
        buffer += "/";
        break;
      case "b":
        buffer += "\b";
        break;
      case "f":
        buffer += "\f";
        break;
      case "n":
        buffer += "\n";
        break;
      case "r":
        buffer += "\r";
        break;
      case "t":
        buffer += "	";
        break;
      case "u":
        var codePoint = v.substring(index + 1, index + 5);
        if (!codePointPattern.test(codePoint)) {
          this.parseError("Illegal escape sequence: \\u" + codePoint);
        }
        buffer += String.fromCharCode(parseInt(codePoint, 16));
        index += 4;
        break;
      default:
        throw this.parseError('Illegal escape sequence: "\\' + c + '"');
    }
    ++index;
    var backslash = v.indexOf("\\", index);
    buffer += v.substring(index, backslash < 0 ? v.length : backslash);
    index = backslash;
  }
  return buffer;
};
TokenStream.prototype.isComment = function() {
  var c = this.expression.charAt(this.pos);
  if (c === "/" && this.expression.charAt(this.pos + 1) === "*") {
    this.pos = this.expression.indexOf("*/", this.pos) + 2;
    if (this.pos === 1) {
      this.pos = this.expression.length;
    }
    return true;
  }
  return false;
};
TokenStream.prototype.isRadixInteger = function() {
  var pos = this.pos;
  if (pos >= this.expression.length - 2 || this.expression.charAt(pos) !== "0") {
    return false;
  }
  ++pos;
  var radix;
  var validDigit;
  if (this.expression.charAt(pos) === "x") {
    radix = 16;
    validDigit = /^[0-9a-f]$/i;
    ++pos;
  } else if (this.expression.charAt(pos) === "b") {
    radix = 2;
    validDigit = /^[01]$/i;
    ++pos;
  } else {
    return false;
  }
  var valid = false;
  var startPos = pos;
  while (pos < this.expression.length) {
    var c = this.expression.charAt(pos);
    if (validDigit.test(c)) {
      pos++;
      valid = true;
    } else {
      break;
    }
  }
  if (valid) {
    this.current = this.newToken(TNUMBER, parseInt(this.expression.substring(startPos, pos), radix));
    this.pos = pos;
  }
  return valid;
};
TokenStream.prototype.isNumber = function() {
  var valid = false;
  var pos = this.pos;
  var startPos = pos;
  var resetPos = pos;
  var foundDot = false;
  var foundDigits = false;
  var c;
  while (pos < this.expression.length) {
    c = this.expression.charAt(pos);
    if (c >= "0" && c <= "9" || !foundDot && c === ".") {
      if (c === ".") {
        foundDot = true;
      } else {
        foundDigits = true;
      }
      pos++;
      valid = foundDigits;
    } else {
      break;
    }
  }
  if (valid) {
    resetPos = pos;
  }
  if (c === "e" || c === "E") {
    pos++;
    var acceptSign = true;
    var validExponent = false;
    while (pos < this.expression.length) {
      c = this.expression.charAt(pos);
      if (acceptSign && (c === "+" || c === "-")) {
        acceptSign = false;
      } else if (c >= "0" && c <= "9") {
        validExponent = true;
        acceptSign = false;
      } else {
        break;
      }
      pos++;
    }
    if (!validExponent) {
      pos = resetPos;
    }
  }
  if (valid) {
    this.current = this.newToken(TNUMBER, parseFloat(this.expression.substring(startPos, pos)));
    this.pos = pos;
  } else {
    this.pos = resetPos;
  }
  return valid;
};
TokenStream.prototype.isOperator = function() {
  var startPos = this.pos;
  var c = this.expression.charAt(this.pos);
  if (c === "+" || c === "-" || c === "*" || c === "/" || c === "%" || c === "^" || c === "?" || c === ":" || c === ".") {
    this.current = this.newToken(TOP, c);
  } else if (c === "\u2219" || c === "\u2022") {
    this.current = this.newToken(TOP, "*");
  } else if (c === ">") {
    if (this.expression.charAt(this.pos + 1) === "=") {
      this.current = this.newToken(TOP, ">=");
      this.pos++;
    } else {
      this.current = this.newToken(TOP, ">");
    }
  } else if (c === "<") {
    if (this.expression.charAt(this.pos + 1) === "=") {
      this.current = this.newToken(TOP, "<=");
      this.pos++;
    } else {
      this.current = this.newToken(TOP, "<");
    }
  } else if (c === "|") {
    if (this.expression.charAt(this.pos + 1) === "|") {
      this.current = this.newToken(TOP, "||");
      this.pos++;
    } else {
      return false;
    }
  } else if (c === "=") {
    if (this.expression.charAt(this.pos + 1) === "=") {
      this.current = this.newToken(TOP, "==");
      this.pos++;
    } else {
      this.current = this.newToken(TOP, c);
    }
  } else if (c === "!") {
    if (this.expression.charAt(this.pos + 1) === "=") {
      this.current = this.newToken(TOP, "!=");
      this.pos++;
    } else {
      this.current = this.newToken(TOP, c);
    }
  } else {
    return false;
  }
  this.pos++;
  if (this.isOperatorEnabled(this.current.value)) {
    return true;
  } else {
    this.pos = startPos;
    return false;
  }
};
TokenStream.prototype.isOperatorEnabled = function(op) {
  return this.parser.isOperatorEnabled(op);
};
TokenStream.prototype.getCoordinates = function() {
  var line = 0;
  var column;
  var newline = -1;
  do {
    line++;
    column = this.pos - newline;
    newline = this.expression.indexOf("\n", newline + 1);
  } while (newline >= 0 && newline < this.pos);
  return {
    line,
    column
  };
};
TokenStream.prototype.parseError = function(msg) {
  var coords = this.getCoordinates();
  throw new Error("parse error [" + coords.line + ":" + coords.column + "]: " + msg);
};
function ParserState(parser2, tokenStream, options) {
  this.parser = parser2;
  this.tokens = tokenStream;
  this.current = null;
  this.nextToken = null;
  this.next();
  this.savedCurrent = null;
  this.savedNextToken = null;
  this.allowMemberAccess = options.allowMemberAccess !== false;
}
ParserState.prototype.next = function() {
  this.current = this.nextToken;
  return this.nextToken = this.tokens.next();
};
ParserState.prototype.tokenMatches = function(token, value) {
  if (typeof value === "undefined") {
    return true;
  } else if (Array.isArray(value)) {
    return contains(value, token.value);
  } else if (typeof value === "function") {
    return value(token);
  } else {
    return token.value === value;
  }
};
ParserState.prototype.save = function() {
  this.savedCurrent = this.current;
  this.savedNextToken = this.nextToken;
  this.tokens.save();
};
ParserState.prototype.restore = function() {
  this.tokens.restore();
  this.current = this.savedCurrent;
  this.nextToken = this.savedNextToken;
};
ParserState.prototype.accept = function(type, value) {
  if (this.nextToken.type === type && this.tokenMatches(this.nextToken, value)) {
    this.next();
    return true;
  }
  return false;
};
ParserState.prototype.expect = function(type, value) {
  if (!this.accept(type, value)) {
    var coords = this.tokens.getCoordinates();
    throw new Error("parse error [" + coords.line + ":" + coords.column + "]: Expected " + (value || type));
  }
};
ParserState.prototype.parseAtom = function(instr) {
  var unaryOps = this.tokens.unaryOps;
  function isPrefixOperator(token) {
    return token.value in unaryOps;
  }
  if (this.accept(TNAME) || this.accept(TOP, isPrefixOperator)) {
    instr.push(new Instruction(IVAR, this.current.value));
  } else if (this.accept(TNUMBER)) {
    instr.push(new Instruction(INUMBER, this.current.value));
  } else if (this.accept(TSTRING)) {
    instr.push(new Instruction(INUMBER, this.current.value));
  } else if (this.accept(TPAREN, "(")) {
    this.parseExpression(instr);
    this.expect(TPAREN, ")");
  } else if (this.accept(TBRACKET, "[")) {
    if (this.accept(TBRACKET, "]")) {
      instr.push(new Instruction(IARRAY, 0));
    } else {
      var argCount = this.parseArrayList(instr);
      instr.push(new Instruction(IARRAY, argCount));
    }
  } else {
    throw new Error("unexpected " + this.nextToken);
  }
};
ParserState.prototype.parseExpression = function(instr) {
  var exprInstr = [];
  if (this.parseUntilEndStatement(instr, exprInstr)) {
    return;
  }
  this.parseVariableAssignmentExpression(exprInstr);
  if (this.parseUntilEndStatement(instr, exprInstr)) {
    return;
  }
  this.pushExpression(instr, exprInstr);
};
ParserState.prototype.pushExpression = function(instr, exprInstr) {
  for (var i = 0, len = exprInstr.length; i < len; i++) {
    instr.push(exprInstr[i]);
  }
};
ParserState.prototype.parseUntilEndStatement = function(instr, exprInstr) {
  if (!this.accept(TSEMICOLON)) return false;
  if (this.nextToken && this.nextToken.type !== TEOF && !(this.nextToken.type === TPAREN && this.nextToken.value === ")")) {
    exprInstr.push(new Instruction(IENDSTATEMENT));
  }
  if (this.nextToken.type !== TEOF) {
    this.parseExpression(exprInstr);
  }
  instr.push(new Instruction(IEXPR, exprInstr));
  return true;
};
ParserState.prototype.parseArrayList = function(instr) {
  var argCount = 0;
  while (!this.accept(TBRACKET, "]")) {
    this.parseExpression(instr);
    ++argCount;
    while (this.accept(TCOMMA)) {
      this.parseExpression(instr);
      ++argCount;
    }
  }
  return argCount;
};
ParserState.prototype.parseVariableAssignmentExpression = function(instr) {
  this.parseConditionalExpression(instr);
  while (this.accept(TOP, "=")) {
    var varName = instr.pop();
    var varValue = [];
    var lastInstrIndex = instr.length - 1;
    if (varName.type === IFUNCALL) {
      if (!this.tokens.isOperatorEnabled("()=")) {
        throw new Error("function definition is not permitted");
      }
      for (var i = 0, len = varName.value + 1; i < len; i++) {
        var index = lastInstrIndex - i;
        if (instr[index].type === IVAR) {
          instr[index] = new Instruction(IVARNAME, instr[index].value);
        }
      }
      this.parseVariableAssignmentExpression(varValue);
      instr.push(new Instruction(IEXPR, varValue));
      instr.push(new Instruction(IFUNDEF, varName.value));
      continue;
    }
    if (varName.type !== IVAR && varName.type !== IMEMBER) {
      throw new Error("expected variable for assignment");
    }
    this.parseVariableAssignmentExpression(varValue);
    instr.push(new Instruction(IVARNAME, varName.value));
    instr.push(new Instruction(IEXPR, varValue));
    instr.push(binaryInstruction("="));
  }
};
ParserState.prototype.parseConditionalExpression = function(instr) {
  this.parseOrExpression(instr);
  while (this.accept(TOP, "?")) {
    var trueBranch = [];
    var falseBranch = [];
    this.parseConditionalExpression(trueBranch);
    this.expect(TOP, ":");
    this.parseConditionalExpression(falseBranch);
    instr.push(new Instruction(IEXPR, trueBranch));
    instr.push(new Instruction(IEXPR, falseBranch));
    instr.push(ternaryInstruction("?"));
  }
};
ParserState.prototype.parseOrExpression = function(instr) {
  this.parseAndExpression(instr);
  while (this.accept(TOP, "or")) {
    var falseBranch = [];
    this.parseAndExpression(falseBranch);
    instr.push(new Instruction(IEXPR, falseBranch));
    instr.push(binaryInstruction("or"));
  }
};
ParserState.prototype.parseAndExpression = function(instr) {
  this.parseComparison(instr);
  while (this.accept(TOP, "and")) {
    var trueBranch = [];
    this.parseComparison(trueBranch);
    instr.push(new Instruction(IEXPR, trueBranch));
    instr.push(binaryInstruction("and"));
  }
};
var COMPARISON_OPERATORS = ["==", "!=", "<", "<=", ">=", ">", "in"];
ParserState.prototype.parseComparison = function(instr) {
  this.parseAddSub(instr);
  while (this.accept(TOP, COMPARISON_OPERATORS)) {
    var op = this.current;
    this.parseAddSub(instr);
    instr.push(binaryInstruction(op.value));
  }
};
var ADD_SUB_OPERATORS = ["+", "-", "||"];
ParserState.prototype.parseAddSub = function(instr) {
  this.parseTerm(instr);
  while (this.accept(TOP, ADD_SUB_OPERATORS)) {
    var op = this.current;
    this.parseTerm(instr);
    instr.push(binaryInstruction(op.value));
  }
};
var TERM_OPERATORS = ["*", "/", "%"];
ParserState.prototype.parseTerm = function(instr) {
  this.parseFactor(instr);
  while (this.accept(TOP, TERM_OPERATORS)) {
    var op = this.current;
    this.parseFactor(instr);
    instr.push(binaryInstruction(op.value));
  }
};
ParserState.prototype.parseFactor = function(instr) {
  var unaryOps = this.tokens.unaryOps;
  function isPrefixOperator(token) {
    return token.value in unaryOps;
  }
  this.save();
  if (this.accept(TOP, isPrefixOperator)) {
    if (this.current.value !== "-" && this.current.value !== "+") {
      if (this.nextToken.type === TPAREN && this.nextToken.value === "(") {
        this.restore();
        this.parseExponential(instr);
        return;
      } else if (this.nextToken.type === TSEMICOLON || this.nextToken.type === TCOMMA || this.nextToken.type === TEOF || this.nextToken.type === TPAREN && this.nextToken.value === ")") {
        this.restore();
        this.parseAtom(instr);
        return;
      }
    }
    var op = this.current;
    this.parseFactor(instr);
    instr.push(unaryInstruction(op.value));
  } else {
    this.parseExponential(instr);
  }
};
ParserState.prototype.parseExponential = function(instr) {
  this.parsePostfixExpression(instr);
  while (this.accept(TOP, "^")) {
    this.parseFactor(instr);
    instr.push(binaryInstruction("^"));
  }
};
ParserState.prototype.parsePostfixExpression = function(instr) {
  this.parseFunctionCall(instr);
  while (this.accept(TOP, "!")) {
    instr.push(unaryInstruction("!"));
  }
};
ParserState.prototype.parseFunctionCall = function(instr) {
  var unaryOps = this.tokens.unaryOps;
  function isPrefixOperator(token) {
    return token.value in unaryOps;
  }
  if (this.accept(TOP, isPrefixOperator)) {
    var op = this.current;
    this.parseAtom(instr);
    instr.push(unaryInstruction(op.value));
  } else {
    this.parseMemberExpression(instr);
    while (this.accept(TPAREN, "(")) {
      if (this.accept(TPAREN, ")")) {
        instr.push(new Instruction(IFUNCALL, 0));
      } else {
        var argCount = this.parseArgumentList(instr);
        instr.push(new Instruction(IFUNCALL, argCount));
      }
    }
  }
};
ParserState.prototype.parseArgumentList = function(instr) {
  var argCount = 0;
  while (!this.accept(TPAREN, ")")) {
    this.parseExpression(instr);
    ++argCount;
    while (this.accept(TCOMMA)) {
      this.parseExpression(instr);
      ++argCount;
    }
  }
  return argCount;
};
ParserState.prototype.parseMemberExpression = function(instr) {
  this.parseAtom(instr);
  while (this.accept(TOP, ".") || this.accept(TBRACKET, "[")) {
    var op = this.current;
    if (op.value === ".") {
      if (!this.allowMemberAccess) {
        throw new Error('unexpected ".", member access is not permitted');
      }
      this.expect(TNAME);
      instr.push(new Instruction(IMEMBER, this.current.value));
    } else if (op.value === "[") {
      if (!this.tokens.isOperatorEnabled("[")) {
        throw new Error('unexpected "[]", arrays are disabled');
      }
      this.parseExpression(instr);
      this.expect(TBRACKET, "]");
      instr.push(binaryInstruction("["));
    } else {
      throw new Error("unexpected symbol: " + op.value);
    }
  }
};
function add(a, b) {
  return Number(a) + Number(b);
}
function sub(a, b) {
  return a - b;
}
function mul(a, b) {
  return a * b;
}
function div(a, b) {
  return a / b;
}
function mod(a, b) {
  return a % b;
}
function concat(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.concat(b);
  }
  return "" + a + b;
}
function equal(a, b) {
  return a === b;
}
function notEqual(a, b) {
  return a !== b;
}
function greaterThan(a, b) {
  return a > b;
}
function lessThan(a, b) {
  return a < b;
}
function greaterThanEqual(a, b) {
  return a >= b;
}
function lessThanEqual(a, b) {
  return a <= b;
}
function andOperator(a, b) {
  return Boolean(a && b);
}
function orOperator(a, b) {
  return Boolean(a || b);
}
function inOperator(a, b) {
  return contains(b, a);
}
function sinh(a) {
  return (Math.exp(a) - Math.exp(-a)) / 2;
}
function cosh(a) {
  return (Math.exp(a) + Math.exp(-a)) / 2;
}
function tanh(a) {
  if (a === Infinity) return 1;
  if (a === -Infinity) return -1;
  return (Math.exp(a) - Math.exp(-a)) / (Math.exp(a) + Math.exp(-a));
}
function asinh(a) {
  if (a === -Infinity) return a;
  return Math.log(a + Math.sqrt(a * a + 1));
}
function acosh(a) {
  return Math.log(a + Math.sqrt(a * a - 1));
}
function atanh(a) {
  return Math.log((1 + a) / (1 - a)) / 2;
}
function log10(a) {
  return Math.log(a) * Math.LOG10E;
}
function neg(a) {
  return -a;
}
function not(a) {
  return !a;
}
function trunc2(a) {
  return a < 0 ? Math.ceil(a) : Math.floor(a);
}
function random(a) {
  return Math.random() * (a || 1);
}
function factorial(a) {
  return gamma(a + 1);
}
function isInteger(value) {
  return isFinite(value) && value === Math.round(value);
}
var GAMMA_G = 4.7421875;
var GAMMA_P = [
  0.9999999999999971,
  57.15623566586292,
  -59.59796035547549,
  14.136097974741746,
  -0.4919138160976202,
  3399464998481189e-20,
  4652362892704858e-20,
  -9837447530487956e-20,
  1580887032249125e-19,
  -21026444172410488e-20,
  21743961811521265e-20,
  -1643181065367639e-19,
  8441822398385275e-20,
  -26190838401581408e-21,
  36899182659531625e-22
];
function gamma(n) {
  var t, x;
  if (isInteger(n)) {
    if (n <= 0) {
      return isFinite(n) ? Infinity : NaN;
    }
    if (n > 171) {
      return Infinity;
    }
    var value = n - 2;
    var res = n - 1;
    while (value > 1) {
      res *= value;
      value--;
    }
    if (res === 0) {
      res = 1;
    }
    return res;
  }
  if (n < 0.5) {
    return Math.PI / (Math.sin(Math.PI * n) * gamma(1 - n));
  }
  if (n >= 171.35) {
    return Infinity;
  }
  if (n > 85) {
    var twoN = n * n;
    var threeN = twoN * n;
    var fourN = threeN * n;
    var fiveN = fourN * n;
    return Math.sqrt(2 * Math.PI / n) * Math.pow(n / Math.E, n) * (1 + 1 / (12 * n) + 1 / (288 * twoN) - 139 / (51840 * threeN) - 571 / (2488320 * fourN) + 163879 / (209018880 * fiveN) + 5246819 / (75246796800 * fiveN * n));
  }
  --n;
  x = GAMMA_P[0];
  for (var i = 1; i < GAMMA_P.length; ++i) {
    x += GAMMA_P[i] / (n + i);
  }
  t = n + GAMMA_G + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, n + 0.5) * Math.exp(-t) * x;
}
function stringOrArrayLength(s) {
  if (Array.isArray(s)) {
    return s.length;
  }
  return String(s).length;
}
function hypot() {
  var sum2 = 0;
  var larg = 0;
  for (var i = 0; i < arguments.length; i++) {
    var arg = Math.abs(arguments[i]);
    var div2;
    if (larg < arg) {
      div2 = larg / arg;
      sum2 = sum2 * div2 * div2 + 1;
      larg = arg;
    } else if (arg > 0) {
      div2 = arg / larg;
      sum2 += div2 * div2;
    } else {
      sum2 += arg;
    }
  }
  return larg === Infinity ? Infinity : larg * Math.sqrt(sum2);
}
function condition(cond, yep, nope) {
  return cond ? yep : nope;
}
function roundTo(value, exp) {
  if (typeof exp === "undefined" || +exp === 0) {
    return Math.round(value);
  }
  value = +value;
  exp = -+exp;
  if (isNaN(value) || !(typeof exp === "number" && exp % 1 === 0)) {
    return NaN;
  }
  value = value.toString().split("e");
  value = Math.round(+(value[0] + "e" + (value[1] ? +value[1] - exp : -exp)));
  value = value.toString().split("e");
  return +(value[0] + "e" + (value[1] ? +value[1] + exp : exp));
}
function setVar(name, value, variables) {
  if (variables) variables[name] = value;
  return value;
}
function arrayIndex(array, index) {
  return array[index | 0];
}
function max(array) {
  if (arguments.length === 1 && Array.isArray(array)) {
    return Math.max.apply(Math, array);
  } else {
    return Math.max.apply(Math, arguments);
  }
}
function min(array) {
  if (arguments.length === 1 && Array.isArray(array)) {
    return Math.min.apply(Math, array);
  } else {
    return Math.min.apply(Math, arguments);
  }
}
function arrayMap(f, a) {
  if (typeof f !== "function") {
    throw new Error("First argument to map is not a function");
  }
  if (!Array.isArray(a)) {
    throw new Error("Second argument to map is not an array");
  }
  return a.map(function(x, i) {
    return f(x, i);
  });
}
function arrayFold(f, init, a) {
  if (typeof f !== "function") {
    throw new Error("First argument to fold is not a function");
  }
  if (!Array.isArray(a)) {
    throw new Error("Second argument to fold is not an array");
  }
  return a.reduce(function(acc, x, i) {
    return f(acc, x, i);
  }, init);
}
function arrayFilter(f, a) {
  if (typeof f !== "function") {
    throw new Error("First argument to filter is not a function");
  }
  if (!Array.isArray(a)) {
    throw new Error("Second argument to filter is not an array");
  }
  return a.filter(function(x, i) {
    return f(x, i);
  });
}
function stringOrArrayIndexOf(target, s) {
  if (!(Array.isArray(s) || typeof s === "string")) {
    throw new Error("Second argument to indexOf is not a string or array");
  }
  return s.indexOf(target);
}
function arrayJoin(sep, a) {
  if (!Array.isArray(a)) {
    throw new Error("Second argument to join is not an array");
  }
  return a.join(sep);
}
function sign(x) {
  return (x > 0) - (x < 0) || +x;
}
var ONE_THIRD = 1 / 3;
function cbrt(x) {
  return x < 0 ? -Math.pow(-x, ONE_THIRD) : Math.pow(x, ONE_THIRD);
}
function expm1(x) {
  return Math.exp(x) - 1;
}
function log1p(x) {
  return Math.log(1 + x);
}
function log2(x) {
  return Math.log(x) / Math.LN2;
}
function Parser(options) {
  this.options = options || {};
  this.unaryOps = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    sinh: Math.sinh || sinh,
    cosh: Math.cosh || cosh,
    tanh: Math.tanh || tanh,
    asinh: Math.asinh || asinh,
    acosh: Math.acosh || acosh,
    atanh: Math.atanh || atanh,
    sqrt: Math.sqrt,
    cbrt: Math.cbrt || cbrt,
    log: Math.log,
    log2: Math.log2 || log2,
    ln: Math.log,
    lg: Math.log10 || log10,
    log10: Math.log10 || log10,
    expm1: Math.expm1 || expm1,
    log1p: Math.log1p || log1p,
    abs: Math.abs,
    ceil: Math.ceil,
    floor: Math.floor,
    round: Math.round,
    trunc: Math.trunc || trunc2,
    "-": neg,
    "+": Number,
    exp: Math.exp,
    not,
    length: stringOrArrayLength,
    "!": factorial,
    sign: Math.sign || sign
  };
  this.binaryOps = {
    "+": add,
    "-": sub,
    "*": mul,
    "/": div,
    "%": mod,
    "^": Math.pow,
    "||": concat,
    "==": equal,
    "!=": notEqual,
    ">": greaterThan,
    "<": lessThan,
    ">=": greaterThanEqual,
    "<=": lessThanEqual,
    and: andOperator,
    or: orOperator,
    "in": inOperator,
    "=": setVar,
    "[": arrayIndex
  };
  this.ternaryOps = {
    "?": condition
  };
  this.functions = {
    random,
    fac: factorial,
    min,
    max,
    hypot: Math.hypot || hypot,
    pyt: Math.hypot || hypot,
    // backward compat
    pow: Math.pow,
    atan2: Math.atan2,
    "if": condition,
    gamma,
    roundTo,
    map: arrayMap,
    fold: arrayFold,
    filter: arrayFilter,
    indexOf: stringOrArrayIndexOf,
    join: arrayJoin
  };
  this.consts = {
    E: Math.E,
    PI: Math.PI,
    "true": true,
    "false": false
  };
}
Parser.prototype.parse = function(expr) {
  var instr = [];
  var parserState = new ParserState(
    this,
    new TokenStream(this, expr),
    { allowMemberAccess: this.options.allowMemberAccess }
  );
  parserState.parseExpression(instr);
  parserState.expect(TEOF, "EOF");
  return new Expression(instr, this);
};
Parser.prototype.evaluate = function(expr, variables) {
  return this.parse(expr).evaluate(variables);
};
var sharedParser = new Parser();
Parser.parse = function(expr) {
  return sharedParser.parse(expr);
};
Parser.evaluate = function(expr, variables) {
  return sharedParser.parse(expr).evaluate(variables);
};
var optionNameMap = {
  "+": "add",
  "-": "subtract",
  "*": "multiply",
  "/": "divide",
  "%": "remainder",
  "^": "power",
  "!": "factorial",
  "<": "comparison",
  ">": "comparison",
  "<=": "comparison",
  ">=": "comparison",
  "==": "comparison",
  "!=": "comparison",
  "||": "concatenate",
  "and": "logical",
  "or": "logical",
  "not": "logical",
  "?": "conditional",
  ":": "conditional",
  "=": "assignment",
  "[": "array",
  "()=": "fndef"
};
function getOptionName(op) {
  return optionNameMap.hasOwnProperty(op) ? optionNameMap[op] : op;
}
Parser.prototype.isOperatorEnabled = function(op) {
  var optionName = getOptionName(op);
  var operators = this.options.operators || {};
  return !(optionName in operators) || !!operators[optionName];
};
var colors = {
  darkred: "#e7040f",
  // red: "#ff4136",
  // lightred: "#ff725c",
  orange: "#ff6300",
  yellow: "#ffd700",
  // lightyellow: "#fbf1a9",
  purple: "#5e2ca5",
  // lightpurple: "#a463f2",
  darkpink: "#d5008f",
  hotpink: "#ff41b4",
  pink: "#ff80cc",
  // lightpink: "#ffa3d7",
  darkgreen: "#137752",
  green: "#19a974",
  //lightgreen: "#9eebcf",
  navy: "#001b44",
  // darkblue: "#1b4b98",
  blue: "#266bd9",
  lightblue: "#96ccff",
  gold: "#ffb700"
};
var parser = new Parser({
  operators: {
    add: true,
    substract: true,
    divide: true,
    multiply: true,
    power: true,
    remainder: true,
    conditional: true,
    logical: true,
    comparison: true
  }
});
parser.consts.\u03C0 = 3.14;
parser.functions.gcd = function(...args) {
  return gcdCalc2(args);
};
parser.functions.lcd = function(...args) {
  return lcdCalc2(args);
};
parser.functions.abs = function(arg) {
  return Math.abs(arg);
};
var eps = 1e-3;
parser.functions.closeTo = function(value, center) {
  const start = center - eps;
  const end = center + eps;
  return start <= value && value <= end;
};
parser.functions.color = function(color, value, id) {
  return value;
};
parser.functions.bgColor = function(bgColor, value, id) {
  return value;
};
function gcdCalc2(numbers) {
  let num = 2, res = 1;
  while (num <= Math.min(...numbers)) {
    if (numbers.every((n) => n % num === 0)) {
      res = num;
    }
    num++;
  }
  return res;
}
function lcdCalcEx2(a, b) {
  return Math.abs(a * b) / gcdCalc2([a, b]);
}
function lcdCalc2(numbers) {
  return numbers.reduce((acc, num) => lcdCalcEx2(acc, num), 1);
}
function evaluate2(expression, context) {
  return parser.parse(expression).evaluate(context);
}
function substitute2(expression, source, replace) {
  return parser.parse(expression).substitute(source, replace);
}
function substituteContext(expression, context) {
  let expr = parser.parse(expression);
  const variables = expr.variables();
  for (let variable of variables) {
    expr = expr.substitute(variable, context[variable]);
  }
  return expr;
}
function evalExpression(expression, quantityOrContext) {
  const expr = typeof expression === "string" ? parser.parse(expression) : toEquationExpr(expression);
  const variables = expr.variables();
  const context = typeof quantityOrContext === "number" ? { [variables.length === 1 ? variables : variables[0]]: quantityOrContext } : quantityOrContext;
  if (variables.length <= Object.keys(context).length) {
    return expr.evaluate(context);
  }
  const res = expr.simplify(context);
  return res.toString();
}
function uniqueColorsKey(key, context) {
  return `${context.uniqueId}color${key}`;
}
function uniqueBgColorsKey(key, context) {
  return `${context.uniqueId}bgcolor${key}`;
}
function recurExpr(node, level, requiredLevel = 0, parentContext = {}) {
  const quantity = node.quantity ?? node.ratio ?? {};
  const { context, expression } = quantity;
  const colors22 = parentContext?.colors ?? {};
  const bgColors = parentContext?.bgColors ?? {};
  if (expression) {
    let expr = parser.parse(expression);
    const variables = expr.variables();
    for (let variable of variables) {
      const res = recurExpr(context[variable], level + 1, requiredLevel, parentContext);
      if (res.substitute != null) {
        expr = parser.parse(cleanUpExpression(expr, variable));
        if (level < requiredLevel) {
          for (let [key, values] of Object.entries(colors22)) {
            if (values.includes(context[variable])) {
              expr = expr.substitute(variable, parser.parse(`color(${key},${variable},${uniqueColorsKey(key, parentContext)})`));
            }
          }
          for (let [key, values] of Object.entries(bgColors)) {
            if (values.includes(context[variable])) {
              expr = expr.substitute(variable, parser.parse(`bgColor(${key},${variable},${uniqueBgColorsKey(key, parentContext)})`));
            }
          }
        }
        expr = expr.substitute(variable, res);
        expr = expr.substitute(`base${variable}`, res);
        expr = expr.substitute(`rest${variable}`, res);
        if (level >= requiredLevel) {
          expr = expr.simplify();
        }
      } else {
        const q = res.quantity ?? res.ratio ?? res.ratios;
        const baseQ = res.baseQuantity;
        const restQ = res.restQuantity;
        if (typeof q == "number" || !isNaN(parseFloat(q)) || Array.isArray(q)) {
          expr = parser.parse(cleanUpExpression(expr, variable));
          if (level >= requiredLevel || Array.isArray(q)) {
            expr = expr.simplify({ [variable]: parentContext?.checkFraction && checkFraction(q) ? getFraction(q) : q });
          } else {
            for (let [key, values] of Object.entries(colors22)) {
              if (values.includes(context[variable])) {
                expr = expr.substitute(variable, parser.parse(`color(${key},${variable},${uniqueColorsKey(key, parentContext)})`));
                if (baseQ != null) {
                  expr = expr.substitute(`base${variable}`, parser.parse(`color(${key},base${variable},${uniqueColorsKey(key, parentContext)})`));
                }
              }
            }
            for (let [key, values] of Object.entries(bgColors)) {
              if (values.includes(context[variable])) {
                expr = expr.substitute(variable, parser.parse(`bgColor(${key},${variable},${uniqueBgColorsKey(key, parentContext)})`));
                if (baseQ != null) {
                  expr = expr.substitute(`base${variable}`, parser.parse(`bgColor(${key},base${variable},${uniqueBgColorsKey(key, parentContext)})`));
                }
              }
            }
            expr = expr.substitute(variable, q);
          }
        } else {
          expr = expr.substitute(variable, q);
        }
        if (baseQ != null) {
          expr = expr.substitute(`base${variable}`, baseQ);
        }
        if (restQ != null) {
          expr = expr.substitute(`rest${variable}`, restQ);
        }
      }
    }
    return expr;
  } else {
    return node;
  }
}
var fractionRegex = /^(-?[0-9]+)\/(-?[0-9]+)$/;
function checkFraction(str) {
  return fractionRegex.test(str);
}
function parseFraction(str) {
  const match = fractionRegex.exec(str);
  if (!match) return null;
  return [Number(match[1]), Number(match[2])];
}
function getFraction(str) {
  const f = parseFraction(str);
  return f[0] / f[1];
}
function toEquationExpr(lastExpr, requiredLevel = 0, context = {}) {
  const final = recurExpr({ quantity: lastExpr }, 0, requiredLevel, context);
  return parser.parse(cleanUpExpression(final));
}
function evaluateNodeToNumber(lastNode) {
  const final = toEquationExpr(lastNode);
  return parseFloat(final.toString());
}
function toEquationExprAsTex(lastExpr, requiredLevel = 0, context = {}) {
  return `$ ${tokensToTex(toEquationExpr(lastExpr, requiredLevel, context).tokens)} $`;
}
function cleanUpExpression(exp, variable = "") {
  const replaced = exp.toString().replaceAll(`${variable}.quantity`, variable).replaceAll(`${variable}.ratios`, variable).replaceAll(`${variable}.ratio`, variable).replaceAll(`${variable}.baseQuantity`, `base${variable}`).replaceAll(`${variable}.restQuantity`, `rest${variable}`);
  return formatNumbersInExpression(replaced);
}
function formatNumbersInExpression(expr) {
  return expr.replace(/(\d*\.\d+|\d+)/g, (match) => {
    const num = parseFloat(match);
    if (!isNaN(num)) {
      return num.toLocaleString("en", { maximumFractionDigits: 6, minimumFractionDigits: 0 }).replace(/,/g, "");
    }
    return match;
  });
}
function solveLinearEquation(lhs, rhs, variable = "x") {
  const expr = `(${typeof lhs === "number" ? lhs : toEquationExpr(lhs)}) - (${typeof rhs === "number" ? rhs : toEquationExpr(rhs)})`;
  const terms = LinearSolver.evaluateExpression(expr, variable);
  const a = terms[variable] || 0;
  const b = terms.constant || 0;
  if (a === 0) {
    if (b === 0) throw "Infinite solutions (identity)";
    else throw "No solution";
  }
  const x = -b / a;
  return x;
}
var LinearSolver = /* @__PURE__ */ (() => {
  function evaluateExpression(expr, variable) {
    const tokens = tokenize(expr);
    const rpn = toRPN(tokens);
    return evalRPN(rpn, variable);
  }
  function tokenize(str) {
    const regex = /\d+\.\d+|\d+|[a-zA-Z]+|[\+\-\*\/\(\)]/g;
    return str.match(regex);
  }
  function toRPN(tokens) {
    const output = [];
    const ops = [];
    const precedence = { "+": 1, "-": 1, "*": 2, "/": 2 };
    const associativity = { "+": "L", "-": "L", "*": "L", "/": "L" };
    tokens.forEach((token) => {
      if (!isNaN(token) || /^[a-zA-Z]+$/.test(token)) {
        output.push(token);
      } else if ("+-*/".includes(token)) {
        while (ops.length > 0 && "*/+-".includes(ops[ops.length - 1])) {
          const top = ops[ops.length - 1];
          if (associativity[token] === "L" && precedence[token] <= precedence[top] || associativity[token] === "R" && precedence[token] < precedence[top]) {
            output.push(ops.pop());
          } else break;
        }
        ops.push(token);
      } else if (token === "(") {
        ops.push(token);
      } else if (token === ")") {
        while (ops.length && ops[ops.length - 1] !== "(") {
          output.push(ops.pop());
        }
        ops.pop();
      }
    });
    while (ops.length) output.push(ops.pop());
    return output;
  }
  function evalRPN(rpn, variable) {
    const stack = [];
    rpn.forEach((token) => {
      if (!isNaN(token)) {
        stack.push({ constant: parseFloat(token) });
      } else if (token === variable) {
        stack.push({ [variable]: 1 });
      } else if ("+-*/".includes(token)) {
        const b = stack.pop();
        const a = stack.pop();
        stack.push(applyOp(a, b, token, variable));
      }
    });
    return stack.pop();
  }
  function applyOp(a, b, op, variable) {
    const aCoeff = a[variable] || 0;
    const bCoeff = b[variable] || 0;
    const aConst = a.constant || 0;
    const bConst = b.constant || 0;
    if (op === "+") {
      return {
        [variable]: aCoeff + bCoeff,
        constant: aConst + bConst
      };
    }
    if (op === "-") {
      return {
        [variable]: aCoeff - bCoeff,
        constant: aConst - bConst
      };
    }
    if (op === "*") {
      if (aCoeff !== 0 && bCoeff !== 0) {
        throw new Error("Non-linear term produced \u2014 equation must remain linear.");
      }
      return {
        [variable]: aCoeff * bConst + bCoeff * aConst,
        constant: aConst * bConst
      };
    }
    if (op === "/") {
      if (bCoeff !== 0) {
        throw new Error("Division by a variable not supported.");
      }
      return {
        [variable]: aCoeff / bConst,
        constant: aConst / bConst
      };
    }
  }
  return {
    evaluateExpression
  };
})();
function solveQuadraticEquation(lhs, rhs, variable = "x") {
  const left = `${typeof lhs === "number" ? lhs : toEquationExpr(lhs)}`;
  const right = `${typeof rhs === "number" ? rhs : toEquationExpr(rhs)}`;
  const leftExpr = QuadraticSolver.evaluateExpression(left, variable);
  const rightExpr = QuadraticSolver.evaluateExpression(right, variable);
  const expr = QuadraticSolver.subtractTerms(leftExpr, rightExpr);
  const a = expr.quadratic || 0;
  const b = expr.linear || 0;
  const c = expr.constant || 0;
  if (a === 0) {
    if (b === 0) {
      throw new Error("Invalid equation.");
    }
    return [-c / b];
  }
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) {
    return [];
  }
  if (discriminant === 0) {
    return [-b / (2 * a)];
  }
  const sqrtD = Math.sqrt(discriminant);
  return [
    (-b + sqrtD) / (2 * a),
    (-b - sqrtD) / (2 * a)
  ];
}
var QuadraticSolver = /* @__PURE__ */ (() => {
  function evaluateExpression(expr, variable) {
    const tokens = tokenize(expr);
    const rpn = toRPN(tokens);
    return evalRPN(rpn, variable);
  }
  function tokenize(str) {
    const regex = /\d+\.\d+|\d+|[a-zA-Z]+|[\+\-\*\/\(\)]/g;
    return str.match(regex);
  }
  function toRPN(tokens) {
    const output = [];
    const ops = [];
    const precedence = {
      "+": 1,
      "-": 1,
      "*": 2,
      "/": 2
    };
    tokens.forEach((token) => {
      if (!isNaN(token) || /^[a-zA-Z]+$/.test(token)) {
        output.push(token);
      } else if ("+-*/".includes(token)) {
        while (ops.length && "+-*/".includes(ops[ops.length - 1]) && precedence[token] <= precedence[ops[ops.length - 1]]) {
          output.push(ops.pop());
        }
        ops.push(token);
      } else if (token === "(") {
        ops.push(token);
      } else if (token === ")") {
        while (ops.length && ops[ops.length - 1] !== "(") {
          output.push(ops.pop());
        }
        ops.pop();
      }
    });
    while (ops.length) {
      output.push(ops.pop());
    }
    return output;
  }
  function evalRPN(rpn, variable) {
    const stack = [];
    rpn.forEach((token) => {
      if (!isNaN(token)) {
        stack.push({
          quadratic: 0,
          linear: 0,
          constant: parseFloat(token)
        });
      } else if (token === variable) {
        stack.push({
          quadratic: 0,
          linear: 1,
          constant: 0
        });
      } else if ("+-*/".includes(token)) {
        const b = stack.pop();
        const a = stack.pop();
        stack.push(applyOp(a, b, token));
      }
    });
    return stack.pop();
  }
  function applyOp(a, b, op) {
    if (op === "+") {
      return {
        quadratic: a.quadratic + b.quadratic,
        linear: a.linear + b.linear,
        constant: a.constant + b.constant
      };
    }
    if (op === "-") {
      return {
        quadratic: a.quadratic - b.quadratic,
        linear: a.linear - b.linear,
        constant: a.constant - b.constant
      };
    }
    if (op === "*") {
      if (a.quadratic && (b.linear || b.quadratic) || b.quadratic && (a.linear || a.quadratic)) {
        throw new Error("Expression exceeds quadratic degree.");
      }
      const quadratic = a.linear * b.linear + a.quadratic * b.constant + b.quadratic * a.constant;
      const linear = a.linear * b.constant + b.linear * a.constant;
      const constant = a.constant * b.constant;
      return {
        quadratic,
        linear,
        constant
      };
    }
    if (op === "/") {
      if (b.linear !== 0 || b.quadratic !== 0) {
        throw new Error("Division by variable expression not supported.");
      }
      return {
        quadratic: a.quadratic / b.constant,
        linear: a.linear / b.constant,
        constant: a.constant / b.constant
      };
    }
  }
  function subtractTerms(a, b) {
    return {
      quadratic: (a.quadratic || 0) - (b.quadratic || 0),
      linear: (a.linear || 0) - (b.linear || 0),
      constant: (a.constant || 0) - (b.constant || 0)
    };
  }
  return {
    evaluateExpression,
    subtractTerms
  };
})();
function tokensToTex(tokens, opts = {}) {
  const options = {
    mulSymbol: "\\cdot",
    // "\\cdot", " ", "\\times", ""
    divMode: "frac",
    // "frac" | "slash"
    stretchyParens: true,
    implicitMul: false,
    ...opts
  };
  const stack = [];
  function parens(str) {
    return options.stretchyParens ? `\\left(${str}\\right)` : `(${str})`;
  }
  for (const tok of tokens) {
    switch (tok.type) {
      case "INUMBER":
        stack.push(String(tok.value));
        break;
      case "IVARNAME":
      case "IVAR":
        stack.push(tok.value);
        break;
      case "IOP1": {
        const a = stack.pop();
        if (tok.value === "sqrt") {
          stack.push(`\\sqrt{${a}}`);
        } else if (["abs"].includes(tok.value)) {
          stack.push(`\\left|${a}\\right|`);
        } else if (["ceil"].includes(tok.value)) {
          stack.push(`\\lceil${a}\\rceil`);
        } else if (["floor"].includes(tok.value)) {
          stack.push(`\\lfloor${a}\\rfloor`);
        } else {
          stack.push(`${tok.value}${parens(a)}`);
        }
        break;
      }
      case "IOP2": {
        const b = stack.pop();
        const a = stack.pop();
        if (tok.value === "/") {
          if (options.divMode === "frac") {
            stack.push(`\\frac{${a}}{${b}}`);
          } else {
            stack.push(`${a} / ${b}`);
          }
        } else if (tok.value === "%") {
          stack.push(`${a} \\bmod ${b}`);
        } else if (tok.value === "^") {
          stack.push(`${parens(a)}^{${b}}`);
        } else if (tok.value === "*") {
          const sym = options.implicitMul ? "" : options.mulSymbol;
          stack.push(`${a}${sym} ${b}`);
        } else {
          const texOps = { "==": "=", "!=": "\\ne", "<=": "\\le", ">=": "\\ge" };
          stack.push(`(${a} ${texOps[tok.value] || tok.value} ${b})`);
        }
        break;
      }
      case "IOP3": {
        const c = stack.pop();
        const b = stack.pop();
        const a = stack.pop();
        stack.push(`${a}\\ ?\\ ${b}\\ :\\ ${c}`);
        break;
      }
      case "FUNCALL":
      case "IFUNCALL": {
        const argCount = tok.value || 0;
        const args = [];
        for (let i = 0; i < argCount; i++) {
          args.unshift(stack.pop());
        }
        const f = stack.pop();
        if (f != null && f != "color" && f != "bgColor") {
        }
        if (tok.value === "sqrt" && args.length === 1) {
          stack.push(`\\sqrt{${args[0]}}`);
        } else if (["gcd", "lcd"].includes(f)) {
          stack.push(`${f}\\left(${args.join(", ")}\\right)`);
        } else if (["sin", "cos", "tan", "log", "ln"].includes(tok.value)) {
          stack.push(`\\${tok.value}\\left(${args.join(", ")}\\right)`);
        } else if (f == "color" && args.length === 3) {
          stack.push(`\\htmlData{var=${args[2]}}{\\htmlClass{axiom}{\\textcolor{${colors[args[0]]}}{${args[1]}}}}`);
        } else if (f == "bgColor" && args.length === 3) {
          stack.push(`\\htmlData{var=${args[2]}}{\\fcolorbox{${colors[args[0]]}}{transparent}{\\(${args[1]}\\)}}`);
        } else {
          stack.push(`${tok.value}\\left(${args.join(", ")}\\right)`);
        }
        break;
      }
      default:
        stack.push(String(tok.value));
    }
  }
  return stack.pop();
}

// src/math/math-configure.ts
var convert = configureMeasurements({
  length: length_default,
  area: area_default,
  volume: volume_default,
  mass: mass_default,
  time: time_default,
  angle: angle_default
});
configure({
  convertToFraction: (d) => new Fraction(d).toFraction(),
  convertToFractionAsLatex: (d) => new Fraction(d).toLatex(),
  convertToUnit: (d, from, to3) => convert(d).from(from).to(to3),
  unitAnchor: (unit) => convert().getUnit(unit)?.unit?.to_anchor,
  solveLinearEquation: (first, second, variable) => solveLinearEquation(first, second, variable),
  solveQuadraticEquation: (first, second, variable) => solveQuadraticEquation(first, second, variable),
  evalExpression: (expression, quantity) => evalExpression(expression, quantity),
  evalNodeToNumber: (expression) => evaluateNodeToNumber(expression),
  substituteContext: (expression, context) => substituteContext(expression, context)
});
var inferenceRuleWithQuestion2 = inferenceRuleWithQuestion;

// src/utils/deduce-utils.ts
function isPredicate(node) {
  return node.kind != null;
}
function last(input) {
  return input.children[input.children.length - 1];
}
function deduceAs(context) {
  return (...children) => {
    return toAs(normalizeDeduceContext(context))(...children.concat(inferenceRule.apply(null, children.map((d) => isPredicate(d) ? d : d.children.slice(-1)[0]))));
  };
}
function normalizeDeduceContext(context) {
  return typeof context === "string" ? { text: context } : context;
}
function deduce(...children) {
  return to(...children.concat(inferenceRule.apply(null, children.map((d) => isPredicate(d) ? d : d.children.slice(-1)[0]))));
}
function toAs(context) {
  return (...children) => {
    return { children, context };
  };
}
function to(...children) {
  return { children };
}
function toCont(child, { agent, entity }) {
  return toPredicate(child, mapToCont({ agent, entity }));
}
function mapToCont({ agent, entity }) {
  return (node) => {
    const typeNode = node;
    return {
      kind: "cont",
      agent: [agent],
      quantity: typeNode.quantity,
      entity: entity != null ? entity.entity : typeNode.kind == "quota" ? typeNode.entityQuota.entity : typeNode.kind == "rate" ? typeNode.entity.entity : typeNode.entity,
      unit: entity != null ? entity.unit : typeNode.kind == "rate" ? typeNode.entity.unit : typeNode.kind == "quota" ? typeNode.entityQuota.unit : typeNode.unit
    };
  };
}
function toPredicate(node, mapFn) {
  const nodeToMap = isPredicate(node) ? node : last(node);
  const newNode = mapFn(nodeToMap);
  return {
    children: [...isPredicate(node) ? [node] : node.children.slice(0, -1), newNode],
    useMapping: true
  };
}
function isEmptyOrWhiteSpace(value) {
  return value == null || typeof value === "string" && value.trim() === "";
}
var mdFormattingFunc = (defaultExpressionDepth, context = null) => ({
  compose: (strings, ...args) => concatString(strings, ...args),
  formatKind: (d) => `[${d.kind.toUpperCase()}]`,
  formatQuantity: (d) => {
    if (typeof d === "number") {
      return d.toLocaleString("cs-CZ");
    } else if (d?.expression != null) {
      return toEquationExprAsTex(d, isObjectContext(context) ? context.depth ?? defaultExpressionDepth : defaultExpressionDepth, isObjectContext(context) ? context : null);
    } else if (typeof d === "string") {
      return d;
    } else {
      return d;
    }
  },
  formatRatio: (d, asPercent) => {
    if (typeof d === "number") {
      return asPercent ? `${(d * 100).toLocaleString("cs-CZ")}%` : new Fraction(d).toFraction();
    } else if (d?.expression != null) {
      const colorContext = isObjectContext(context) ? context : null;
      const requiredLevel = isObjectContext(context) ? context.depth ?? defaultExpressionDepth : defaultExpressionDepth;
      return asPercent ? toEquationExprAsTex({ ...d, expression: `(${d.expression}) * 100` }, requiredLevel, colorContext) : toEquationExprAsTex(d, requiredLevel, colorContext);
    } else if (typeof d === "string") {
      return d;
    } else {
      return d;
    }
  },
  formatEntity: (d, unit) => {
    const res = [unit, d].filter((d2) => d2 != null).join(" ");
    return isEmptyOrWhiteSpace(res) ? "" : `__${res.trim()}__`;
  },
  formatAgent: (d) => `**${Array.isArray(d) ? d.join() : d}**`,
  formatSequence: (d) => `${formatSequence(d)}`,
  formatTable: (data) => `vzor opakov\xE1n\xED ${data.map((d) => d[1]).join()}`
});
var mdFormatting = mdFormattingFunc(0);
var mermaidFormatting = {
  ...mdFormatting,
  formatKind: (d) => ``
};
function formatSequence(type) {
  const simplify2 = (d, op = "") => d !== 1 ? `${d}${op}` : "";
  if (type.kind === "arithmetic")
    return `${type.sequence.join()} => a^n^ = ${type.sequence[0]} + ${type.commonDifference}(n-1)`;
  if (type.kind === "quadratic") {
    const [first, second] = type.sequence;
    const { A, B, C } = nthQuadraticElements(first, second, type.secondDifference);
    const parts = [`${simplify2(A)}n^2^`];
    if (B !== 0) {
      parts.concat(`${simplify2(B)}n`);
    }
    if (C !== 0) {
      parts.concat(`${simplify2(C)}n`);
    }
    return `${type.sequence.join()} => a^n^ = ${parts.map((d, i) => `${i !== 0 ? " + " : ""}${d}`)}`;
  }
  if (type.kind === "geometric") {
    return `${type.sequence.join()} => a^n^ = ${simplify2(type.sequence[0], "*")}${type.commonRatio}^(n-1)^`;
  }
}
function formatPredicate(d, formatting) {
  const { formatKind, formatAgent, formatEntity: formatEntity2, formatQuantity, formatRatio: formatRatio2, formatSequence: formatSequence2, formatTable, compose } = { ...mdFormatting, ...formatting };
  if (isQuantityPredicate(d) && d.quantity == null || isRatioPredicate(d) && d.ratio == null || isRatiosPredicate(d) && d.ratios == null) {
    return formatKind(d);
  }
  let result = "";
  switch (d.kind) {
    case "cont":
      result = compose`${formatAgent(d.agent)}=${d.asRatio ? formatRatio2(d.quantity) : formatQuantity(d.quantity)}${d.entity != "" || d.unit != "" ? " " : ""}${formatEntity2(d.entity, d.unit)}`;
      break;
    case "comp":
      if (isNumber(d.quantity)) {
        result = d.quantity === 0 ? compose`${formatAgent(d.agentA)} je rovno ${formatAgent(d.agentB)}` : compose`${formatAgent(d.agentA)} ${d.quantity > 0 ? "v\xEDce" : "m\xE9n\u011B"} než ${formatAgent(d.agentB)} o ${formatQuantity(Math.abs(d.quantity))}${d.entity != "" ? " " : ""}${formatEntity2(d.entity, d.unit)}`;
      } else {
        result = compose`rozdíl o ${formatQuantity(d.quantity)} ${formatEntity2(d.entity, d.unit)} mezi ${formatAgent(d.agentA)} a ${formatAgent(d.agentB)}`;
      }
      break;
    case "transfer":
      if (isNumber(d.quantity)) {
        result = d.quantity === 0 ? compose`${formatAgent(d.agentReceiver.name)} je rovno ${formatAgent(d.agentSender.name)}` : d.agentReceiver === d.agentSender ? compose`změna o ${formatQuantity(d.quantity)} ${formatEntity2(d.entity, d.unit)} mezi ${formatAgent(d.agentSender.nameBefore)} a ${formatAgent(d.agentSender.nameAfter)}` : compose`${formatQuantity(Math.abs(d.quantity))} ${formatEntity2(d.entity, d.unit)}, ${formatAgent(d.quantity > 0 ? d.agentSender.name : d.agentReceiver.name)} => ${formatAgent(d.quantity > 0 ? d.agentReceiver.name : d.agentSender.name)}`;
      } else {
        result = d.agentReceiver === d.agentSender ? compose`změna o ${formatQuantity(d.quantity)} ${formatEntity2(d.entity, d.unit)} mezi ${formatAgent(d.agentSender.nameBefore)} a ${formatAgent(d.agentSender.nameAfter)}` : compose`transfer o ${formatQuantity(d.quantity)} ${formatEntity2(d.entity, d.unit)} mezi ${formatAgent(d.agentSender.name)} a ${formatAgent(d.agentReceiver.name)}`;
      }
      break;
    case "delta":
      result = d.quantity === 0 ? compose`${formatAgent(d.agent.nameBefore ?? d.agent.name)} je rovno ${formatAgent(d.agent.nameAfter ?? d.agent.name)}` : compose`změna o ${formatQuantity(d.quantity)} ${formatEntity2(d.entity, d.unit)} mezi ${formatAgent(d.agent.nameBefore ?? d.agent.name)} a ${formatAgent(d.agent.nameAfter ?? d.agent.name)}`;
      break;
    case "comp-ratio":
      if (isNumber(d.ratio)) {
        const between = d.ratio > 1 / 2 && d.ratio < 2;
        result = between || d.asPercent ? compose`${formatAgent(d.agentA)} ${d.ratio < 1 ? "m\xE9n\u011B" : "v\xEDce"} o ${formatRatio2(d.ratio > 1 ? d.ratio - 1 : 1 - d.ratio, d.asPercent)} než ${formatAgent(d.agentB)}` : compose`${formatAgent(d.agentA)} ${formatRatio2(d.ratio > 1 ? Math.abs(d.ratio) : 1 / Math.abs(d.ratio), false)} krát ${d.ratio > 1 ? "v\xEDce" : "m\xE9n\u011B"} než ${formatAgent(d.agentB)}`;
      } else {
        result = compose`poměr ${formatQuantity(d.ratio)} mezi ${formatAgent(d.agentA)} a ${formatAgent(d.agentB)}`;
      }
      break;
    case "comp-diff":
      result = compose`${formatAgent(d.difference)}=${formatQuantity(d.quantity)}${d.entity != "" ? " " : ""}${formatEntity2(d.entity, d.unit)}`;
      break;
    case "ratio":
      result = compose`${formatAgent(d.part)} z ${formatAgent(d.whole)}=${formatRatio2(d.ratio, d.asPercent)}`;
      break;
    case "ratios":
      result = compose`${formatAgent(d.whole)} ${joinArray(d.parts?.map((d2) => formatAgent(d2)), ":")} v poměru ${joinArray(d.ratios?.map((d2) => formatQuantity(d2)), ":")}`;
      break;
    case "sum":
    case "sum-combine":
      result = compose`${formatKind(d)} ${joinArray(d.partAgents?.map((d2) => formatAgent(d2)), " + ")}`;
      break;
    case "product":
    case "product-combine":
      result = compose`${formatKind(d)} ${joinArray(d.partAgents?.map((d2) => formatAgent(d2)), " * ")}`;
      break;
    case "rate":
      result = compose`${formatAgent(d.agent)} ${d.asRatio ? formatRatio2(d.quantity) : formatQuantity(d.quantity)} ${formatEntity2(d.entity.entity, d.entity.unit)} per ${isNumber(d.baseQuantity) && d.baseQuantity == 1 ? "" : formatQuantity(d.baseQuantity)}${d.entityBase.entity != "" ? " " : ""}${formatEntity2(d.entityBase.entity, d.entityBase.unit)}`;
      break;
    case "quota":
      result = d.entityQuota == null ? formatKind(d) : compose`${formatAgent(d.agent)} ${formatQuantity(d.quantity)} ${formatEntity2(d.entity.entity, d.entity.unit)} ${isNumber(d.baseQuantity) && d.baseQuantity == 1 ? "po " : `pro ka\u017Ed\xE9 ${formatQuantity(d.baseQuantity)} ${formatEntity2(d.entity.entity, d.entity.unit)} po `} ${formatQuantity(d.quotaQuantity)}${d.entityQuota.entity != "" ? " " : ""}${formatEntity2(d.entityQuota.entity, d.entityQuota.unit)} ${isNumber(d.restQuantity) ? d.restQuantity !== 0 ? ` se zbytkem ${formatQuantity(d.restQuantity)}${d.entityQuota.entity != "" ? " " : ""}${formatEntity2(d.entityQuota.entity, d.entityQuota.unit)}` : "" : `se zbytkem ${formatQuantity(d.restQuantity)}${d.entityQuota.entity != "" ? " " : ""}${formatEntity2(d.entityQuota.entity, d.entityQuota.unit)}`}`;
      break;
    case "sequence":
      result = compose`${d.type != null ? formatSequence2(d.type) : ""}`;
      break;
    case "pattern":
      result = compose`${formatTable(
        [
          ...[1, 2, 3, 4, 5].map((pos) => [pos, evaluate2(d.nthTerm, { n: pos }), d.nthTermFormat != null ? d.nthTermFormat(pos) : substitute2(d.nthTerm, "n", pos.toString())]),
          ["...", "...", "..."]
        ]
      )}`;
      break;
    case "nth-part":
      result = compose`${formatAgent(d.agent)}`;
      break;
    case "nth":
      result = compose`${formatEntity2(d.entity)}`;
      break;
    case "unit":
      result = compose`převod na ${d.unit}`;
      break;
    case "proportion":
      result = compose`${d.inverse ? "nep\u0159\xEDm\xE1" : "p\u0159\xEDm\xE1"} úměra mezi ${d.entities.join(" a ")}`;
      break;
    case "common-sense":
      result = compose`${d.description}`;
      break;
    case "comp-angle":
      result = compose`${formatAngle(d.relationship)}`;
      break;
    case "eval-expr":
    case "eval-formula":
      const { predicate, expression } = d;
      result = predicate.kind === "cont" ? compose`${formatAgent(predicate.agent)} = [${expression}]${predicate.entity != "" ? " " : ""}${formatEntity2(predicate.entity, predicate.unit)}` : predicate.kind === "rate" ? compose`${formatAgent(predicate.agent)} [${expression}]${predicate.entity.entity != "" ? " " : ""}${formatEntity2(predicate.entity.entity, predicate.entity.unit)} per ${isNumber(predicate.baseQuantity) && predicate.baseQuantity == 1 ? "" : formatQuantity(predicate.baseQuantity)}${predicate.entityBase.entity != "" ? " " : ""}${formatEntity2(predicate.entityBase.entity, predicate.entityBase.unit)}` : compose`${expression}`;
      break;
    case "simplify-expr":
      result = compose`substituce za ${JSON.stringify(d.context)}`;
      break;
    case "tuple":
      result = d.items != null ? compose`${joinArray(d.items.map((d2) => formatPredicate(d2, formatting)), ", ")}` : formatKind(d);
      break;
    case "eval-option":
      result = d.value === void 0 ? compose`${d.optionValue != null ? `Volba [${d.optionValue}]: ${d.expectedValue != null ? d.expectedValueOptions?.asFraction ? formatRatio2(d.expectedValue) : formatQuantity(d.expectedValue) : d.expressionNice}` : d.expressionNice}` : compose`${d.value === true ? "Pravda" : d.value === false ? "Nepravda" : d.value != null ? `Volba [${d.value}]` : "N/A"}`;
      break;
    default:
      result = formatKind(d);
      break;
  }
  return result;
}
function joinArray(arr, sep) {
  return arr?.flatMap(
    (d, index) => index < arr.length - 1 ? [d, sep] : [d]
  );
}
function concatString(strings, ...substitutions) {
  const formattedString = strings.reduce((acc, curr, i) => {
    const substitution = substitutions[i];
    const res = substitution ? `${curr}${Array.isArray(substitution) ? substitution.join("") : substitution}` : curr;
    return `${acc}${res}`;
  }, "");
  return formattedString;
}
function createLazyMap(thunks) {
  const lazyMap = {};
  for (const key in thunks) {
    Object.defineProperty(lazyMap, key, {
      get() {
        try {
          return thunks[key]();
        } catch (error) {
          console.error(`Error in "${key}":`, error);
          throw error;
        }
      },
      configurable: true,
      enumerable: true
    });
  }
  return lazyMap;
}
var anglesNames = {
  alpha: "\u{1D6FC}",
  beta: "\u{1D6FD}",
  gamma: "\u{1D6FE}",
  delta: "\u{1D6FF}",
  theta: "\u{1D703}",
  lambda: "\u{1D706}",
  omega: "\u{1D714}",
  phi: "\u{1D711}"
};
function isObjectContext(context) {
  return context != null && typeof context === "object";
}

// src/ctedu/2026-01-06/index.ts
var __default = createLazyMap({
  1: () => porovnani(),
  3.1: () => rovnosti().prvni,
  3.2: () => rovnosti().druha,
  3.3: () => rovnosti().treti,
  5: () => tajuplnyOstrov(),
  6: () => obdelnik(),
  7.1: () => procenta().prvni,
  7.2: () => procenta().druha,
  7.3: () => procenta().treti
});
function porovnani() {
  return {
    deductionTree: deduce(
      deduce(
        counter("prvn\xED zadan\xE9 \u010D\xEDslo", 7),
        counter("\u010Dty\u0159n\xE1sobek", 4),
        product("prvn\xED zadan\xE9 \u010D\xEDslo")
      ),
      counter("druh\xE9 zadan\xE9 \u010D\xEDslo", 140),
      ctor("comp-ratio")
    ),
    convertToTestedValue: (value) => 1 / value.ratio
  };
}
function rovnosti() {
  const entityTime = "\u010Das";
  return {
    prvni: {
      deductionTree: deduce(
        deduce(
          contArea("lev\xE1 strana", 0.45, "m2"),
          ctorUnit("cm2")
        ),
        contArea("prav\xE1 strana", 20),
        ctorDifference("zbytek do rovnosti")
      )
    },
    druha: {
      deductionTree: deduce(
        deduce(
          contVolume("prav\xE1 strana", 2, "l"),
          ctorUnit("cm3")
        ),
        deduce(
          contVolume("lev\xE1 strana", 0.8, "dm3"),
          ctorUnit("cm3")
        ),
        ctorDifference("zbytek do rovnosti na lev\xE9 stran\u011B")
      )
    },
    treti: {
      deductionTree: deduce(
        deduce(
          deduce(
            cont("prav\xE1 strana", 0.75, entityTime, "h"),
            ctorUnit("min")
          ),
          counter("desetin\xE1sobek", 10),
          product("celkem prav\xE1 strana")
        ),
        cont("lev\xE1 strana", 30, entityTime, "min"),
        ctor("quota")
      )
    }
  };
}
function tajuplnyOstrov() {
  const dim2 = dimensionEntity();
  const ostrovLabel = "ostrov";
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          contLength(ostrovLabel, 1256, "m"),
          cont(ostrovLabel, 4, "po\u010Det obejit\xED"),
          ctorRate([ostrovLabel, "obvod"])
        ),
        evalFormulaAsCont(formulaRegistry.circumReference.circle, (x) => x.r, "polom\u011Br ostrova", { entity: dim2.length.entity, unit: "m" })
      ),
      ctorOption("C", 50)
    )
  };
}
function obdelnik() {
  const dim2 = dimensionEntity();
  const AC = contLength("AC", 24);
  const SD = contLength("SD", 10);
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          SD,
          AC,
          evalFormulaAsCont(formulaRegistry.surfaceArea.triangle, (x) => x.S, "troj\xFAheln\xEDk ACD", dim2.area)
        ),
        ...doubleProduct("obdeln\xEDk ABCD")
      ),
      ctorOption("D", 240)
    )
  };
}
function procenta() {
  const entityDeti = "d\u011Bti";
  const entitySamolepky = "samolepky";
  const entityCena = "cena";
  const unit = "K\u010D";
  const tabor3 = cont("t\xE1bor", 2400, entityCena, unit);
  return {
    prvni: {
      deductionTree: deduce(
        deduce(
          deduce(
            cont("ubytov\xE1no ve stanech", 120, entityDeti),
            cont("t\xE1bor celkem", 160, entityDeti),
            ctorPercent()
          ),
          ctorComplement("nebylo ubytov\xE1no ve stanech")
        ),
        ctorOption("B", 25, { asPercent: true })
      )
    },
    druha: {
      deductionTree: deduce(
        deduce(
          deduce(
            compRelative("Petr", "Luk\xE1\u0161", 1 / 4),
            ctor("invert-comp-ratio")
          ),
          ctor("convert-percent")
        ),
        ctorOption("A", 20, { asPercent: true })
      )
    },
    treti: {
      deductionTree: deduce(
        deduce(
          deduce(
            deduce(
              deduce(
                tabor3,
                ratio("t\xE1bor", "doprava", 1 / 5)
              ),
              cont("ubytov\xE1n\xED", 1080, entityCena, unit),
              sum("doprava a ubytov\xE1n\xED")
            ),
            tabor3,
            ctorPercent()
          ),
          ctorComplement("stravov\xE1n\xED")
        ),
        ctorOption("E", 35, { asPercent: true })
      )
    }
  };
}

// src/ctedu/2026-01-13/index.ts
var __default2 = createLazyMap({
  4: () => obyvatelSporty(),
  5: () => velikostUhlu(),
  6.1: () => procenta2().treti,
  6.2: () => procenta2().druhy,
  6.3: () => procenta2().druhyPocet
});
function obyvatelSporty() {
  const entity = "obyvatel";
  const celkem = cont("celkem", 250, entity);
  const golf = deduce(
    celkem,
    percent("celkem", "golf", 52)
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          celkem,
          golf,
          ctorDifference("jen tenis")
        ),
        deduce(
          last(golf),
          ratio("golf", "tenis a golf", 2 / 5)
        ),
        sum("tenis")
      ),
      ctorOption("C", 172)
    )
  };
}
function velikostUhlu() {
  const pravyB = contAngle("SBA", 90);
  const B = contAngle("CBS", 30);
  return {
    deductionTree: deduceAs("ozna\u010D\xEDme bod S na stran\u011B CD tak, \u017Ee je SB je kolm\xE9 k CD")(
      deduce(
        deduce(
          deduce(
            B,
            deduce(
              pravyB,
              compAngle("SBA", "CSB", "alternate-interior")
            ),
            triangleAngle("SCB")
          ),
          compAngle("SCB", "BAD", "opposite-in-parallelogram")
        ),
        deduce(
          pravyB,
          contAngle("BSA", 59),
          triangleAngle("BAS")
        ),
        ctorDifference(anglesNames.alpha)
      ),
      ctorOption("B", 29)
    )
  };
}
function procenta2() {
  const entity = "testy";
  const prvni = "prvn\xED den";
  const druhy = "druh\xFD den";
  const treti = "posledn\xED den";
  const celkem = cont("celkem", 170, entity);
  const prvniDen = cont(prvni, "x", entity);
  const druhyDenCompare = compRatio(druhy, prvni, 5);
  const druhyDen = deduce(
    prvniDen,
    druhyDenCompare
  );
  const tretiDen = deduce(
    prvniDen,
    compRelative(treti, prvni, -1 / 5)
  );
  return {
    treti: {
      deductionTree: tretiDen
    },
    druhy: {
      deductionTree: druhyDen
    },
    druhyPocet: {
      deductionTree: deduce(
        deduce(
          deduce(
            prvniDen,
            last(druhyDen),
            last(tretiDen),
            sum("celkem")
          ),
          celkem,
          ctorLinearEquation(prvni, { entity }, "x")
        ),
        druhyDenCompare
      )
    }
  };
}

// src/ctedu/2026-01-20/index.ts
var __default3 = createLazyMap({
  1: () => strihaniCtvercu(),
  2.1: () => kosoctverec().prvni,
  2.2: () => kosoctverec().druha,
  3.1: () => dort().prumer,
  3.2: () => dort().objem,
  4.1: () => ctverec().strana,
  4.2: () => ctverec().obvod,
  5.1: () => valec().polomerPodstavy,
  5.2: () => valec().objemValce,
  6.1: () => triangleExample().obsahABD,
  6.2: () => triangleExample().obsahABCD
});
function strihaniCtvercu() {
  const dim2 = dimensionEntity();
  const ctverecLabel = "\u010Dtverec";
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            contArea("obd\xE9ln\xEDk", 7.2, "dm2"),
            ctorUnit("cm2")
          ),
          cont("obd\xE9ln\xEDk", 20, ctverecLabel),
          ctor("rate")
        ),
        evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.a, [ctverecLabel, "strana"], dim2.length)
      ),
      evalFormulaAsCont(formulaRegistry.circumReference.square, (x) => x.o, [ctverecLabel, "obvod"], dim2.length)
    )
  };
}
function kosoctverec() {
  const dim2 = dimensionEntity();
  const stranaAL = deduce(
    contLength("strana KM", 24),
    ...halfProduct("strana AL")
  );
  const stranaAK = deduce(
    deduce(
      contArea("troj\xFAhlen\xEDk ALK", 30),
      ...doubleProduct("obd\xE9ln\xEDk KLSK")
    ),
    stranaAL,
    evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, (x) => x.b, "strana AK", dim2.length)
  );
  return {
    prvni: {
      deductionTree: deduce(
        stranaAK,
        ...doubleProduct("AD")
      )
    },
    druha: {
      deductionTree: deduce(
        deduce(
          last(stranaAL),
          last(stranaAK),
          pythagoras("LK", ["AK", "AL"])
        ),
        cont("koso\u010Dtverec KLMN", 4, "strana"),
        product("koso\u010Dtverec KLMN")
      )
    }
  };
}
function dort() {
  const dim2 = dimensionEntity();
  const stranaCtverce = deduce(
    deduce(
      contArea("\u0159ez dortem", 200),
      ...halfProduct("polovina \u0159ezu dortem")
    ),
    evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.a, "strana \u010Dtverce", dim2.length)
  );
  return {
    prumer: {
      deductionTree: deduce(
        deduce(
          counter("hodnota", 144),
          evalExprAsCont("sqrt(x)", "polom\u011Br t\xE1cu", dim2.length)
        ),
        ...doubleProduct("pr\u016Fm\u011Br t\xE1cu")
      )
    },
    objem: {
      deductionTree: deduce(
        deduce(
          stranaCtverce,
          evalFormulaAsCont(formulaRegistry.surfaceArea.circle, (x) => x.S, "plocha z\xE1kladny dortu", dim2.area)
        ),
        toCont(last(stranaCtverce), { agent: "v\xFD\u0161ka dortu" }),
        product("dort", [], dim2.volume)
      )
    }
  };
}
function ctverec() {
  const dim2 = dimensionEntity();
  const ctverecKLMN = deduce(
    contArea("\u010Dern\xE1 plocha", 27),
    deduce(
      deduce(
        counter("b\xEDl\xFD \u010Dtverec", 12),
        evalFormulaAsCont(formulaRegistry.circumReference.square, (x) => x.a, "b\xEDl\xFD \u010Dtverec", dim2.length)
      ),
      evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.S, "b\xEDl\xFD \u010Dtverec", dim2.area)
    ),
    sum("\u010Dtverec KLMN")
  );
  return {
    strana: {
      deductionTree: deduce(
        ctverecKLMN,
        evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.a, "strana LM", dim2.length)
      )
    },
    obvod: {
      deductionTree: deduce(
        deduce(
          deduce(
            last(ctverecKLMN),
            contArea("\u0161ed\xE1 plocha", 64),
            sum("\u010Dtverec ABCD")
          ),
          evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.a, "strana AB", dim2.length)
        ),
        evalFormulaAsCont(formulaRegistry.circumReference.square, (x) => x.o, "\u010Dtverec ABCD", dim2.length)
      )
    }
  };
}
function valec() {
  const polomer = deduce(
    deduceAs("podstava kv\xE1dr")(
      contLength("strana a", 16),
      contLength("strana b", 12),
      pythagoras("uhlop\u0159\xED\u010Dka", ["strana a", "strana b"])
    ),
    ...halfProduct("polom\u011Br")
  );
  return {
    polomerPodstavy: {
      deductionTree: polomer
    },
    objemValce: {
      deductionTree: deduce(
        deduce(
          deduce(
            polomer,
            circleArea("podstava")
          ),
          contLength("v\xFD\u0161ka", 20),
          baseAreaVolume("v\xE1lec")
        ),
        ctorRound(100)
      )
    }
  };
}
function triangleExample() {
  const height = contLength("v\xFD\u0161ka BC", 10);
  const abd = deduce(
    contLength("z\xE1kladna AB", 8),
    height,
    triangleArea("troj\xFAheln\xEDk ABD")
  );
  return {
    obsahABD: {
      deductionTree: abd
    },
    obsahABCD: {
      deductionTree: deduce(
        last(abd),
        deduce(
          contLength("z\xE1kladna CD", 12),
          height,
          triangleArea("troj\xFAheln\xEDk BCD")
        ),
        sum("obsah ABCD")
      )
    }
  };
}

// src/ctedu/2026-01-27/index.ts
var __default4 = createLazyMap({
  1: () => porovnani2(),
  4.1: () => bazen().pocetCerpadel,
  4.2: () => bazen().pomer,
  4.3: () => bazen().pocetHodin,
  5.1: () => krouzkyATridy().rozdil,
  5.2: () => krouzkyATridy().procent,
  5.3: () => krouzkyATridy().pomer,
  6: () => obdelnik2(),
  7: () => hranol()
});
function porovnani2() {
  return {
    deductionTree: deduce(
      deduce(
        counter("prvn\xED zadan\xE9 \u010D\xEDslo", 8),
        evalExprAsCont("x^2", "mocnina prvn\xEDho \u010D\xEDsla", { entity: "" })
      ),
      deduce(
        counter("druh\xE9 zadan\xE9 \u010D\xEDslo", 256),
        evalExprAsCont("sqrt(x)", "odmocnina druh\xE9ho \u010D\xEDsla", { entity: "" })
      )
    )
  };
}
function bazen() {
  const entity = "doba";
  const unit = "h";
  const entityCerpadlo = "\u010Derpadlo";
  const umeraDobaCerpadlo = proportion(true, [entity, entityCerpadlo]);
  const potrebaEntity = "pot\u0159eba";
  return {
    pomer: {
      deductionTree: deduce(
        cont(["nov\u011B", "skute\u010Dn\u011B na\u010Derp\xE1no"], 9, entityCerpadlo),
        deduce(
          deduce(
            deduce(
              cont(["nov\u011B"], 16, entityCerpadlo),
              cont(["p\u016Fvodn\u011B"], 8, entityCerpadlo),
              ctor("comp-ratio")
            ),
            umeraDobaCerpadlo
          ),
          cont(["p\u016Fvodn\u011B", potrebaEntity], 36, entity, unit)
        ),
        ctorPercent()
      )
    },
    pocetCerpadel: {
      deductionTree: deduce(
        deduce(
          deduce(
            cont("nov\u011B", 24, entity, unit),
            cont("p\u016Fvodn\u011B", 36, entity, unit),
            ctor("comp-ratio")
          ),
          umeraDobaCerpadlo
        ),
        cont("p\u016Fvodn\u011B", 8, entityCerpadlo)
      )
    },
    pocetHodin: {
      deductionTree: deduce(
        cont("za\u010D\xE1tek napou\u0161t\u011Bn\xED", 8, entity, unit),
        deduce(
          deduce(
            deduce(
              deduce(
                cont(["nov\u011B"], 24, entityCerpadlo),
                cont(["p\u016Fvodn\u011B"], 8, entityCerpadlo),
                ctor("comp-ratio")
              ),
              umeraDobaCerpadlo
            ),
            cont(["p\u016Fvodn\u011B", "cel\xFD baz\xE9n"], 36, entity, unit)
          ),
          deduce(
            ratio("cel\xFD baz\xE9n", "napu\u0161t\u011Bno de\u0161t\u011Bm", 1 / 3),
            ctorComplement("zbytek baz\xE9nu")
          )
        ),
        ctorSlide("baz\xE9n zcela napu\u0161t\u011Bn")
      )
    }
  };
}
function krouzkyATridy() {
  const entity = "\u017E\xE1k";
  const entityBase = "jednotka grafu";
  const hudebniLabel = "hudebn\xED";
  const sachovyLabel = "\u0161achov\xFD";
  const robotickyLabel = "robotick\xFD";
  const hudebni8 = cont(`${hudebniLabel} 8.`, 5, entityBase);
  const hudebni9 = cont(`${hudebniLabel} 9.`, 4, entityBase);
  const sachovy8 = cont(`${sachovyLabel} 8.`, 4, entityBase);
  const sachovy9 = cont(`${sachovyLabel} 9.`, 7, entityBase);
  const roboticky8 = cont(`${robotickyLabel} 8.`, 3, entityBase);
  const roboticky9 = cont(`${robotickyLabel} 9.`, 8, entityBase);
  const jednotka = deduce(
    cont("rozd\xEDl 9. a 8.", 14, entity),
    deduce(
      deduce(
        hudebni9,
        sachovy9,
        roboticky9,
        sum("9.")
      ),
      deduce(
        hudebni8,
        sachovy8,
        roboticky8,
        sum("8.")
      ),
      ctorDifference("rozd\xEDl 9. a 8.")
    ),
    ctor("rate")
  );
  return {
    rozdil: {
      deductionTree: deduce(
        jednotka,
        deduce(sachovy9, sachovy8, ctorDifference(sachovyLabel))
      )
    },
    procent: {
      deductionTree: deduce(
        hudebni8,
        hudebni9,
        ctorComparePercent()
      )
    },
    pomer: {
      deductionTree: deduce(
        roboticky8,
        roboticky9,
        ctorRatios(robotickyLabel)
      ),
      convertToTestedValue: (value) => value.ratios.join(":")
    }
  };
}
function obdelnik2() {
  const dim2 = dimensionEntity();
  const kratsi = contLength("krat\u0161\xED strana", 9);
  const delsi = deduce(
    contArea("obd\xE9ln\xEDk ABCD", 108),
    kratsi,
    evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, (x) => x.b, "del\u0161\xED strana", dim2.length)
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          delsi,
          kratsi,
          pythagoras("\xFAhlop\u0159\xED\u010Dka", ["krat\u0161\xED strana", "del\u0161\xED strana"])
        ),
        last(delsi)
      ),
      ctorOption("C", 3)
    )
  };
}
function hranol() {
  const dim2 = dimensionEntity();
  const strana = deduce(
    contLength(["hranol", "obvod"], 20),
    evalFormulaAsCont(formulaRegistry.circumReference.square, (x) => x.a, "strana", dim2.length)
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          contLength(["v\xE1lec", "v\xFD\u0161ka"], 10),
          deduce(
            contLength(["v\xE1lec", "polom\u011Br"], 1, "dm"),
            ctorUnit("cm")
          ),
          evalFormulaAsCont(formulaRegistry.volume.cylinder, (x) => x.V, "v\xE1lec", dim2.volume)
        ),
        deduce(
          strana,
          last(strana),
          contLength(["hranol", "v\xFD\u0161ka"], 10),
          evalFormulaAsCont(formulaRegistry.volume.cuboid, (x) => x.V, "hranol", dim2.volume)
        ),
        ctorDifference("rozd\xEDl")
      ),
      ctorOption("A", 2890)
    )
  };
}

// src/ctedu/2026-02-03/index.ts
var __default5 = createLazyMap({
  1: () => vypocet(),
  4: () => obrazec(),
  5: () => trojuhelnik(),
  6: () => procenta3()
});
function vypocet() {
  return {
    deductionTree: deduce(
      deduce(
        counter("1. prvo\u010D\xEDslo", 2),
        counter("2. prvo\u010D\xEDslo", 3),
        counter("3. prvo\u010D\xEDslo", 5),
        counter("4. prvo\u010D\xEDslo", 7),
        counter("5. prvo\u010D\xEDslo", 11),
        counter("6. prvo\u010D\xEDslo", 13),
        counter("7. prvo\u010D\xEDslo", 17),
        counter("8. prvo\u010D\xEDslo", 19),
        sum("sou\u010Det")
      ),
      ratio("sou\u010Det", "sedmina", 1 / 7)
    )
  };
}
function trojuhelnik() {
  const dim2 = dimensionEntity();
  const zakladna = contLength("z\xE1kladna AB", 16);
  const ramenoBC = deduce(
    deduce(
      contArea("troj\xFAhlen\xEDk ABC", 120),
      zakladna,
      evalFormulaAsCont(formulaRegistry.surfaceArea.triangle, (x) => x.h, "v\xFD\u0161ka", dim2.length)
    ),
    deduce(
      zakladna,
      ...halfProduct("polovina z\xE1kladny")
    ),
    pythagoras("p\u0159epona BC", ["v\xFD\u0161ka", "polovina z\xE1kladny"])
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            contArea("troj\xFAhlen\xEDk ABC", 120),
            zakladna,
            evalFormulaAsCont(formulaRegistry.surfaceArea.triangle, (x) => x.h, "v\xFD\u0161ka", dim2.length)
          ),
          deduce(
            zakladna,
            ...halfProduct("polovina z\xE1kladny")
          ),
          pythagoras("rameno BC", ["v\xFD\u0161ka", "polovina z\xE1kladny"])
        ),
        contLength("rameno AC", 17),
        sum("celkem")
      ),
      ctorOption("C", 34)
    )
  };
}
function obrazec() {
  const dim2 = dimensionEntity("dm");
  const pulkruh = "p\u016Flkruh";
  const ctvrtKruh = "\u010Dtvrtkruh";
  const polomer = "polom\u011Br";
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            deduce(
              contLength([pulkruh, polomer], 1, "dm"),
              evalFormulaAsCont(formulaRegistry.surfaceArea.circle, (x) => x.S, pulkruh, dim2.area)
            ),
            ...halfProduct(pulkruh)
          ),
          deduce(
            deduce(
              contLength([ctvrtKruh, polomer], 2, "dm"),
              evalFormulaAsCont(formulaRegistry.surfaceArea.circle, (x) => x.S, ctvrtKruh, dim2.area)
            ),
            ...quaterProduct(ctvrtKruh)
          ),
          sum("\u0161ed\xFD obrazec")
        ),
        ctorUnit("cm2")
      ),
      ctorOption("C", 471)
    )
  };
}
function procenta3() {
  return {
    deductionTree: deduce(
      deduce(
        compRelative("cena na podzim", "cena v l\xE9t\u011B", 1 / 2),
        compRelativePercent("cena na ja\u0159e", "cena v l\xE9t\u011B", 25)
      ),
      ctor("convert-percent")
    )
  };
}

// src/ctedu/2026-02-10/index.ts
var __default6 = createLazyMap({
  1: () => vypocet2(),
  4.1: () => firma().zeny,
  4.2: () => firma().muzi,
  4.3: () => firma().celkemZen,
  5: () => plaveckyBazen(),
  6: () => procenta4(),
  7: () => problemy()
});
function vypocet2() {
  return {
    deductionTree: deduce(
      contAngle("1. \xFAhel", 25, "arcmin"),
      deduce(
        contAngle("2. \xFAhel", 5),
        ctorUnit("arcmin")
      ),
      ctor("comp-ratio")
    ),
    convertToTestedValue: (value) => 1 / value.ratio
  };
}
function firma() {
  const entity = "osob";
  const zeny = cont(["firma", "zam\u011Bstnan\xE9 \u017Eeny"], "x", entity);
  const celkem = cont(["firma", "zam\u011Bstn\xE1no celkem"], 200, entity);
  const zenyNaPracovisti = deduce(
    ratio("zam\u011Bstnan\xE9 \u017Eeny", "v\u010Dera na pracovi\u0161ti", 1 / 3),
    zeny
  );
  const muziNaPracovisti = deduce(
    ratio("zam\u011Bstnan\xED mu\u017Ei", "v\u010Dera na pracovi\u0161ti", 2 / 5),
    deduce(
      celkem,
      zeny,
      ctorDifference("zam\u011Bstnan\xED mu\u017Ei")
    )
  );
  return {
    zeny: {
      deductionTree: zenyNaPracovisti
    },
    muzi: {
      deductionTree: muziNaPracovisti
    },
    celkemZen: {
      deductionTree: deduce(
        deduce(
          last(zenyNaPracovisti),
          last(muziNaPracovisti),
          sum("v\u010Dera na pracovi\u0161ti celkem")
        ),
        cont(["firma", "v\u010Dera na pracovi\u0161ti celkem"], 70, entity),
        ctorLinearEquation("zam\u011Bstnan\xE9 \u017Eeny", { entity }, "x")
      )
    }
  };
}
function plaveckyBazen() {
  const entity = "dosp\u011Bl\xFDch";
  return {
    deductionTree: deduce(
      deduce(
        cont("celkem", 680, entity),
        compRelativePercent("mu\u017Ei", "\u017Eeny", -30),
        nthPart("mu\u017Ei")
      ),
      ctorOption("E", 280)
    )
  };
}
function procenta4() {
  const entity = "K\u010D";
  const cenaPoSleve = deduce(
    cont(["kolo", "p\u016Fvodn\u011B"], 3e4, entity),
    compRelativePercent("zlevn\u011Bno", "p\u016Fvodn\u011B", -20)
  );
  return {
    deductionTree: deduce(
      deduce(
        cenaPoSleve,
        compRelativePercent("zdra\u017Eeno", "zlevn\u011Bno", 20)
      ),
      ctorOption("C", 28800)
    )
  };
}
function problemy() {
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          compRelative("Kl\xE1ra", "Petr", -1 / 5),
          ctor("invert-comp-ratio")
        ),
        ctor("convert-percent")
      ),
      ctorOption("D", 25, { asPercent: true })
    )
  };
}

// src/ctedu/2026-02-17/index.ts
var __default7 = createLazyMap({
  1: () => maliri(),
  2.1: () => svadleny().dobaPleteni,
  2.2: () => svadleny().pocetOsob,
  2.3: () => svadleny().dobaPleteniRuznyPocetOsob,
  3.1: () => finacniMatika().vraceno,
  3.2: () => finacniMatika().urokPoDani,
  3.3: () => finacniMatika().cena,
  4: () => beh(),
  5.1: () => meritko().sirka,
  5.2: () => meritko().delka,
  5.3: () => meritko().obsah,
  6.1: () => procenta5().neznameCislo,
  6.2: () => procenta5().procento,
  6.3: () => procenta5().cerpadla
});
function maliri() {
  const entityOsob = "mal\xED\u0159\u016F";
  const entity = "velikost";
  const timeEntity = {
    entity: "doba",
    unit: "hodin"
  };
  const puvodne = "p\u016Fvodn\u011B";
  const nove = "nov\u011B";
  const zakazkaLabel = "zak\xE1zka";
  const maliruLabel = "mal\xED\u0159\u016F";
  const dobaLabel = "doba";
  return {
    deductionTree: deduce(
      compRelative([nove, zakazkaLabel].join(" "), [puvodne, zakazkaLabel].join(" "), 1 / 2),
      deduce(
        deduce(
          deduce(
            cont(nove, 4, entityOsob),
            cont(puvodne, 5, entityOsob),
            ctor("comp-ratio")
          ),
          proportion(true, [maliruLabel, dobaLabel])
        ),
        cont([[puvodne, zakazkaLabel].join(" "), puvodne, dobaLabel], 24, timeEntity.entity, timeEntity.unit)
      )
    )
  };
}
function svadleny() {
  const entityOsob = "\u0161vadleny";
  const entity = "velikost";
  const timeEntity = {
    entity: "doba",
    unit: "dn\xED"
  };
  const puvodne = "p\u016Fvodn\u011B";
  const nove = "nov\u011B";
  const osobLabel = "po\u010Det \u0161vadlen";
  const dobaLabel = "doba pleten\xED";
  const zakazka = "upleten\xED cel\xE9ho svetru";
  const dobaPleteniDny = cont([puvodne, dobaLabel, zakazka], 20, timeEntity.entity, timeEntity.unit);
  const dobaPleteni = (noveQuantity) => deduce(
    deduce(
      deduce(
        cont(nove, noveQuantity, entityOsob),
        cont(puvodne, 10, entityOsob),
        ctor("comp-ratio")
      ),
      proportion(true, ["po\u010Det \u0161vadlen", dobaLabel])
    ),
    dobaPleteniDny
  );
  return {
    dobaPleteni: {
      deductionTree: deduce(
        dobaPleteni(4),
        ctorOption("E", 50)
      )
    },
    pocetOsob: {
      deductionTree: deduce(
        deduce(
          deduce(
            deduce(
              cont(nove, 5, timeEntity.entity, timeEntity.unit),
              cont(puvodne, 20, timeEntity.entity, timeEntity.unit),
              ctor("comp-ratio")
            ),
            proportion(true, [osobLabel, dobaLabel])
          ),
          cont([puvodne, osobLabel], 10, entityOsob)
        ),
        ctorOption("D", 40)
      )
    },
    dobaPleteniRuznyPocetOsob: {
      deductionTree: deduce(
        deduce(
          dobaPleteni(8),
          ratio(zakazka, "1. polovina", 1 / 2)
        ),
        ctorOption("B", 12.5)
      )
    }
  };
}
function finacniMatika() {
  const entity = "K\u010D";
  const pujckaLabel = "vyp\u016Fj\u010Den\xE1 \u010D\xE1stka";
  const vkladLabel = "vklad";
  const urokLabel = "\xFArok";
  const srazkovaDan = percent(urokLabel, "sr\xE1\u017Ekov\xE1 da\u0148", 15);
  const pujcka = cont(pujckaLabel, 1e4, entity);
  const vklad = cont(vkladLabel, 5e5, entity);
  const urokKeVkladu = deduce(
    vklad,
    percent(vkladLabel, urokLabel, 3)
  );
  return {
    vraceno: {
      deductionTree: deduce(
        deduce(
          deduce(
            pujcka,
            percent(pujckaLabel, urokLabel, 16)
          ),
          pujcka,
          sum("vr\xE1cen\xE1 \u010D\xE1stka")
        ),
        ctorOption("D", 11600)
      )
    },
    urokPoDani: {
      deductionTree: deduce(
        deduce(
          urokKeVkladu,
          deduce(
            last(urokKeVkladu),
            srazkovaDan
          ),
          ctorDifference("\xFArok po ode\u010Dten\xED sr\xE1\u017Ekov\xE9 dan\u011B")
        ),
        ctorOption("F", "jin\xFD v\xFDsledek")
      )
    },
    cena: {
      deductionTree: deduce(
        deduce(
          deduce(
            cont(["tenisky", "leden"], 8e3, entity),
            compRelativePercent("\xFAnor", "leden", 10)
          ),
          compRelativePercent("b\u0159ezen", "\xFAnor", 10)
        ),
        ctorOption("A", 9680)
      )
    }
  };
}
function beh() {
  const entity = "doba";
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            cont("Albert", 1, entity, "h"),
            ctorUnit("min")
          ),
          cont("Albert", 42, entity, "min"),
          sum("Albert")
        ),
        ratios("doba b\u011Bhu", ["Hugo", "Albert"], [2, 3]),
        nthPart("Hugo")
      ),
      cont("hodin", 60, entity, "min"),
      ctor("quota")
    ),
    convertToTestedValue: (value) => ({ hodin: value.quantity, minut: value.restQuantity })
  };
}
function procenta5() {
  const entity = "litr";
  const entityBase = "hodin";
  const vykon = compRatio("ni\u017E\u0161\xED v\xFDkon", "vy\u0161\u0161\xED v\xFDkon", 3 / 7);
  const vyssiVykon = rate("vy\u0161\u0161\xED v\xFDkon", 560, entity, entityBase, 2);
  return {
    neznameCislo: {
      deductionTree: deduce(
        deduce(
          cont("zv\u011Bt\u0161en\xE9 \u010D\xEDslo", 777, ""),
          compRelativePercent("zv\u011Bt\u0161en\xE9 \u010D\xEDslo", "nezn\xE1m\xE9 \u010D\xEDslo", 5)
        ),
        ctorOption("D", 740)
      )
    },
    procento: {
      deductionTree: deduce(
        deduce(
          cont("zv\u011Bt\u0161en\xE9 \u010D\xEDslo", 7 / 8, ""),
          cont("p\u016Fvodn\xED \u010D\xEDslo", 1 / 4, ""),
          ctorComparePercent()
        ),
        ctorOption("A", 250, { asPercent: true, asRelative: true })
      )
    },
    cerpadla: {
      deductionTree: deduce(
        deduce(
          deduce(
            vykon,
            vyssiVykon
          ),
          cont("ni\u017E\u0161\xED v\xFDkon", 5, entityBase)
        ),
        ctorOption("C", 600)
      )
    }
  };
}
function meritko() {
  const dim2 = dimensionEntity();
  const skutecnostLabel = "skute\u010Dnost";
  const planLabel = "pl\xE1n";
  const widthLabel = "\u0161\xED\u0159ka";
  const lengthLabel = "d\xE9lka";
  const skutecnostSirka = cont([widthLabel], 12, skutecnostLabel, "m");
  const planSirka = cont([widthLabel], 4, planLabel, "cm");
  const planDelka = deduce(
    cont([lengthLabel], 0.75, planLabel, "dm"),
    ctorUnit("cm")
  );
  const meritko2 = (label) => deduce(
    deduce(
      cont([label], 12, skutecnostLabel, "m"),
      ctorUnit("cm")
    ),
    cont([label], 4, planLabel, "cm"),
    ctor("rate")
  );
  const skutecnostDelka = deduce(
    deduce(
      deduce(
        cont([lengthLabel], 0.75, planLabel, "dm"),
        ctorUnit("cm")
      ),
      last(meritko2(lengthLabel))
    ),
    ctorUnit("m")
  );
  return {
    sirka: {
      deductionTree: deduce(
        meritko2(widthLabel),
        ctorBooleanOption(3e3)
      )
    },
    delka: {
      deductionTree: deduce(
        skutecnostDelka,
        ctorBooleanOption(22, "greater")
      )
    },
    obsah: {
      deductionTree: deduce(
        deduce(
          deduce(
            deduce(
              skutecnostSirka,
              last(skutecnostDelka),
              productCombine("obsah", { entity: skutecnostLabel, unit: "m2" })
            ),
            ctorUnit("cm2")
          ),
          deduce(
            planSirka,
            last(planDelka),
            productCombine("obsah", { entity: planLabel, unit: "cm2" })
          ),
          ctor("rate")
        ),
        ctorBooleanOption(9e4)
      )
    }
  };
}

// src/math/M9A-2025/index.ts
var M9A_2025_default = createLazyMap({
  //1:() => porovnani(),
  5.1: () => pozemek().sirkaDum,
  5.2: () => pozemek().rozlohaVolnyPozemek,
  6.1: () => sud().vzestupObjem,
  6.2: () => sud().vzestupVyska,
  7.1: () => uhly().alfa,
  7.2: () => uhly().beta,
  7.3: () => uhly().gamma,
  8.1: () => zahon().obvod,
  8.2: () => zahon().rozdilPocetRostlin,
  8.3: () => zahon().nejmensiPocetCerveneKvetoucich,
  12: () => bazen2(),
  13: () => pelhrimov(),
  14: () => znamkyPrumer(),
  15.1: () => organizatoriPercent(),
  15.2: () => soutez(),
  15.3: () => atletika()
  //16.1:() =>  obrazce().pocetTmavyObrazec,
});
function pozemek() {
  const pozemek2 = contLength("c", 30, "m");
  const obsahPozemek = deduce(
    pozemek2,
    squareArea("pozemek", "m2")
  );
  const obsahDum = deduce(
    obsahPozemek,
    compRatio("d\u016Fm", "pozemek", 1 / 5)
  );
  return {
    sirkaDum: {
      deductionTree: deduce(
        obsahDum,
        deduce(
          compRatio("a", "c", 1 / 2),
          pozemek2
        ),
        evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, (x) => x.b, "d\u016Fm", dimensionEntity("m").length)
      )
    },
    rozlohaVolnyPozemek: {
      deductionTree: deduce(
        last(obsahPozemek),
        deduce(
          last(obsahDum),
          deduce(
            percent("pozemek", "rybn\xEDk", 18),
            last(obsahPozemek)
          ),
          sum("dum a rybnik")
        ),
        ctorDifference("voln\xFD pozemkek")
      )
    }
  };
}
function sud() {
  const dim2 = dimensionEntity();
  const dnoSudu = contArea("dno sudu", 1500);
  const vzestupHladiny = deduce(
    deduce(cont("p\u0159ibylo vody", 3, dim2.volume.entity, "l"), ctorUnit(dim2.volume.unit)),
    dnoSudu,
    evalFormulaAsCont(formulaRegistry.volume.baseArea, (x) => x.h, "vzestup hladiny", dim2.length)
  );
  return {
    vzestupObjem: {
      deductionTree: deduce(
        deduce(
          dnoSudu,
          deduce(cont("vzestup hladiny", 10, dim2.length.entity, "mm"), ctorUnit("cm")),
          baseAreaVolume("p\u0159ibylo vody")
        ),
        ctorUnit("l")
      )
    },
    vzestupVyska: {
      deductionTree: deduce(
        vzestupHladiny,
        ctorUnit("mm")
      )
    }
  };
}
function uhly() {
  const angleLabel = "zadan\xFD";
  const angle1 = contAngle(angleLabel, 30);
  const angle2 = contAngle(angleLabel, 130);
  return {
    alfa: {
      deductionTree: deduce(
        angle1,
        compAngle(angleLabel, anglesNames.alpha, "alternate-interior")
      )
    },
    beta: {
      deductionTree: deduce(
        deduce(angle2, compAngle(angleLabel, "vedle k zadan\xE9mu", "supplementary")),
        compAngle("vedle k zadan\xE9mu", anglesNames.beta, "corresponding")
      )
    },
    gamma: {
      deductionTree: deduceAs("pravo\xFAhl\xFD troj\xFAheln\xEDk, vytvo\u0159en\xFD mezi p\u0159\xEDmkami r,t,q, kde r a t jsou kolm\xE9")(
        deduce(
          deduce(angle2, compAngle(angleLabel, "bod R", "supplementary")),
          contRightAngle(),
          triangleAngle("zb\xFDvaj\xEDc\xED vrchol")
        ),
        compAngle("zb\xFDvaj\xEDc\xED vrchol", anglesNames.gamma, "supplementary")
      )
    }
  };
}
function zahon() {
  const dim2 = dimensionEntity();
  const entity = "po\u010Det";
  const pocetRostlinQuantity = 65;
  const pocetRostlin = cont("rostliny", pocetRostlinQuantity, entity);
  const rozestup = rate("rostliny", 40, dim2.length, entity);
  const obvod = deduce(
    pocetRostlin,
    rozestup
  );
  const kratsiStranaLabel = "krat\u0161\xED strana";
  const delsiStranaLabel = "del\u0161\xED strana";
  const delsiStrana = deduce(
    ratios("rostliny", [kratsiStranaLabel, kratsiStranaLabel, kratsiStranaLabel, delsiStranaLabel], [3 / 4, 3 / 4, 3 / 4, 1]),
    obvod
  );
  const velikostSkupina = to(
    primeFactors([pocetRostlinQuantity]),
    commonSense(`kombinace 5x13 nebo 13x5, vybereme v\u011Bt\u0161\xED po\u010Det opakov\xE1n\xED a men\u0161\xED skupinu, aby jsme doc\xEDlili men\u0161\xEDho po\u010Dtu \u010Derven\xFDch r\u016F\u017E\xED`),
    cont("velikost skupina(dohromady b\xEDl\xE9 a \u010Derven\xE9 rostliny)", 5, entity)
  );
  return {
    obvod: {
      deductionTree: deduce(obvod, ctorUnit("m"))
    },
    rozdilPocetRostlin: {
      deductionTree: deduce(
        deduce(
          delsiStrana,
          rozestup
        ),
        deduce(
          deduce(
            compRelative(kratsiStranaLabel, delsiStranaLabel, -1 / 4),
            last(delsiStrana)
          ),
          rozestup
        )
      )
    },
    nejmensiPocetCerveneKvetoucich: {
      deductionTree: deduce(
        deduce(
          velikostSkupina,
          cont("b\xEDl\xFDch rostlin", 2, entity),
          ctorDifference("\u010Derven\xFDch rostlin")
        ),
        deduce(
          pocetRostlin,
          last(velikostSkupina),
          ctor("quota")
        ),
        product("\u010Derven\xFDch rostlin")
      )
    }
  };
}
function bazen2() {
  const unit = "m";
  const agentLabel = "baz\xE9n";
  const dnoLabel = "\u0161ikm\xE9 dno";
  const zonaLabel = "prohlouben\xED z\xF3na pro plavce";
  const delka = contLength(agentLabel, 40, unit);
  const sirka = cont(agentLabel, 10, unit);
  const vyska = cont(agentLabel, 1, unit);
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          delka,
          sirka,
          vyska,
          cuboidVolume(agentLabel, "m3")
        ),
        deduce(
          deduce(
            cont(zonaLabel, 20, "d\xE9lka", unit),
            cont(zonaLabel, 1, "v\xFD\u0161ka", unit),
            sirka,
            cuboidVolume(zonaLabel, "m3")
          ),
          ratio(zonaLabel, dnoLabel, 1 / 2)
        ),
        sum("baz\xE9n celkem")
      ),
      ctorOption("A", 500)
    )
  };
}
function pelhrimov() {
  const entity = "osob";
  const entityBase = "term\xEDn";
  const prihlasek = cont("t\xE1bor p\u0159ihl\xE1\u0161eno", 375, entity);
  const pocet = cont("t\xE1bor nab\xEDzeno", 2, entityBase);
  return {
    deductionTree: deduce(
      deduce(
        prihlasek,
        deduce(
          deduce(
            deduce(
              deduce(
                ratio("t\xE1bor nab\xEDzeno", "p\u0159ihl\xE1\u0161eno 1. term\xEDn", 6 / 5),
                percent("t\xE1bor nab\xEDzeno", "p\u0159ihl\xE1\u0161eno 2. term\xEDn", 130),
                sum("t\xE1bor p\u0159ihl\xE1\u0161eno")
              ),
              prihlasek
            ),
            cont("t\xE1bor nab\xEDzeno", 1, entityBase),
            ctor("rate")
          ),
          pocet
        ),
        ctorDifference("odm\xEDtnuto")
      ),
      ctorOption("B", 75)
    )
  };
}
function organizatoriPercent() {
  const entity = "osoby";
  const entityBase = "dru\u017Estvo";
  const celkem = cont("nastoupilo", 200, entity);
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          celkem,
          deduce(
            cont("hr\xE1\u010Di", 10, entityBase),
            rate("hr\xE1\u010Di", 11, entity, entityBase)
          ),
          ctorDifference("organiz\xE1to\u0159i")
        ),
        celkem,
        ctorPercent()
      ),
      ctorOption("B", 45, { asPercent: true })
    )
  };
}
function znamkyPrumer() {
  const entity = "hodnota";
  const entityPocet = "zn\xE1mka";
  const pocetJednicek = cont("jedni\u010Dky", "x", entityPocet);
  const pocetDvojek = cont("dvojky", "x", entityPocet);
  const pocetCelkem = cont("celkem", 20, entityPocet);
  const pocetTrojek = deduce(
    pocetCelkem,
    deduce(
      pocetJednicek,
      pocetDvojek,
      sum("celkem")
    ),
    ctorDifference("")
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            pocetJednicek,
            deduce(pocetDvojek, cont("dvojka", 2, entity), product("dvojka")),
            deduce(pocetTrojek, cont("trojka", 3, entity), product("trojka")),
            sum("celkem", { entity })
          ),
          pocetCelkem,
          ctor("rate")
        ),
        rate("aritmetick\xFD pr\u016Fm\u011Br", 1.8, entity, entityPocet),
        ctorLinearEquation("jedni\u010Dka", { entity: entityPocet }, "x")
      ),
      ctorOption("D", 8)
    )
  };
}
function soutez() {
  const entity = "osoby";
  const entityBase = "dru\u017Estvo";
  const druzstva = cont("celkem", 20, entityBase);
  const viceMuzuLabel = "dru\u017Estvo s jednou \u017Eenou";
  const viceZenLabel = "dru\u017Estvo s jedn\xEDm mu\u017Eem";
  const women = "\u017Eena";
  const ratiosDruzstva = deduce(
    compRatio(viceZenLabel, viceMuzuLabel, 4),
    ctorRatios("celkem")
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            ratiosDruzstva,
            druzstva,
            nthPart(viceMuzuLabel)
          ),
          deduce(
            deduce(
              last(ratiosDruzstva),
              druzstva,
              nthPart(viceZenLabel)
            ),
            rate(viceZenLabel, 2, entity, entityBase)
          ),
          sum(women, { entity })
        ),
        deduce(druzstva, rate("celkem", 3, entity, entityBase)),
        ctorPercent()
      ),
      ctorOption("E", 60, { asPercent: true })
    )
  };
}
function atletika() {
  const entity = "atlet";
  const ostep = cont("o\u0161t\u011Bp", 12, entity);
  const skok = deduce(
    ostep,
    compRelative("skok", "o\u0161t\u011Bp", 1 / 2)
  );
  const beh2 = deduce(
    skok,
    compRelative("skok", "b\u011Bh", -2 / 5)
  );
  return {
    deductionTree: deduce(
      deduce(
        beh2,
        deduce(
          ostep,
          last(skok),
          last(beh2),
          sum("celkem")
        ),
        ctorPercent()
      ),
      ctorOption("C", 50, { asPercent: true })
    )
  };
}

// src/math/M9B-2025/index.ts
var M9B_2025_default = createLazyMap({
  1: () => porovnani3(),
  7.1: () => salaty().druhyDenTrzba,
  7.2: () => salaty().druhyDenVyrazSPromenou,
  7.3: () => salaty().pocetSalatu,
  8.1: () => pravouhlyLichobeznik().obsah,
  8.2: () => pravouhlyLichobeznik().obvod,
  8.3: () => pravouhlyLichobeznik().obvodRovnobeznik,
  11.1: () => zahrada().jabloneVsMagnolie,
  11.2: () => zahrada().levanduleABazalkaVsHortenzie,
  11.3: () => zahrada().ruzePlocha,
  12: () => uhelAlfa(),
  14: () => dort2(),
  15.1: () => tabor().percentPerVedouci,
  15.2: () => tabor().mladsiPercent,
  15.3: () => tabor().pocetDivek
});
function porovnani3() {
  const entity = "kusy";
  const vstupenkaDestskaLabel = "vstupenka d\u011Btsk\xE1";
  const vstupenkaDospelyLabel = "vstupenka dosp\u011Bl\xFD";
  const porovnat = compRatio(vstupenkaDestskaLabel, vstupenkaDospelyLabel, 2 / 5);
  const celkem = cont("celkem", 330, "K\u010D");
  const pocetDeti = cont(vstupenkaDestskaLabel, 3, entity);
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          porovnat,
          ctorRatios("celkem")
        ),
        pocetDeti,
        nthPartFactor(vstupenkaDestskaLabel)
      ),
      celkem,
      nthPart(vstupenkaDestskaLabel)
    )
  };
}
function salaty() {
  const entity = "sal\xE1t";
  const den1Ratio = ratio("celkem", "prod\xE1no 1.den", 1 / 3);
  const den2vsDen1 = compRelative("prod\xE1no 2.den", "prod\xE1no 1.den", -1 / 3);
  const celkem = cont("celkem", 5400, "K\u010D");
  const den2 = deduce(
    den1Ratio,
    den2vsDen1
  );
  const den2Trzba = deduce(
    den2,
    celkem
  );
  return {
    druhyDenTrzba: {
      deductionTree: den2Trzba
    },
    druhyDenVyrazSPromenou: {
      deductionTree: deduce(
        last(den2),
        cont("celkem", "x", entity)
      )
    },
    pocetSalatu: {
      deductionTree: deduce(
        deduce(
          deduce(
            deduce(
              deduce(
                den1Ratio,
                last(den2),
                sum("prodano za dva dny")
              ),
              ctorComplement("prod\xE1no 3.den")
            ),
            celkem
          ),
          cont("prod\xE1no 3.den", 120, "sal\xE1t"),
          ctor("rate")
        ),
        celkem
      )
    }
  };
}
function dort2() {
  const vetsiKorpus = contLength("v\u011Bt\u0161\xED korpus", 8);
  const mensiKorpus = deduce(
    vetsiKorpus,
    compRelative("men\u0161\xED korpus", "v\u011Bt\u0161\xED korpus", -1 / 4)
  );
  const height = contLength("korpus", 5);
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          vetsiKorpus,
          vetsiKorpus,
          height,
          cuboidVolume("v\u011Bt\u0161\xED korpus")
        ),
        deduce(
          mensiKorpus,
          last(mensiKorpus),
          height,
          cuboidVolume("men\u0161\xED korpus")
        ),
        sum("celkem")
      ),
      ctorOption("D", 500)
    )
  };
}
function uhelAlfa() {
  const soucetUhluVTrojuhelniku = contTringleAngleSum();
  const praveRameho = deduce(
    ratios(triangleAngleSumAgent, ["vrcholov\xFD \xFAhel", "lev\xE9 rameno", "prav\xE9 rameno"], [40, 70, 70]),
    soucetUhluVTrojuhelniku
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            deduce(
              praveRameho,
              compAngle("prav\xE9 rameno", "p\u0159\xEDmka p", "corresponding")
            ),
            compAngle("p\u0159\xEDmka p", "vrchol A", "alternate-exterior")
          ),
          last(praveRameho),
          triangleAngle("vrchol C")
        ),
        compAngle("vrchol C", anglesNames.alpha, "supplementary")
      ),
      ctorOption("B", 140)
    )
  };
}
function pravouhlyLichobeznik() {
  const agentLabel = "lichob\u011B\u017En\xEDk";
  const spodniZakladna = contLength("spodn\xED z\xE1kladna", 140);
  const horniZakladna = contLength("horn\xED z\xE1kladna", 100);
  const height = contLength(`${agentLabel} v\xFD\u0161ka`, 30);
  const prepona = deduce(
    deduce(
      spodniZakladna,
      horniZakladna,
      ctorDifference("z\xE1kladna")
    ),
    height,
    pythagoras("p\u0159epona", ["v\xFD\u0161ka", "z\xE1kladna"])
  );
  const obvod = deduce(
    prepona,
    horniZakladna,
    spodniZakladna,
    height,
    sum(`${agentLabel} obvod`)
  );
  return {
    obsah: {
      deductionTree: deduce(
        deduce(
          spodniZakladna,
          height,
          triangleArea(agentLabel)
        ),
        deduce(
          horniZakladna,
          height,
          triangleArea(agentLabel)
        ),
        sum(agentLabel)
      )
    },
    obvod: {
      deductionTree: obvod
    },
    obvodRovnobeznik: {
      deductionTree: deduce(
        deduce(
          last(obvod),
          ratios(`${agentLabel} obvod`, ["men\u0161\xED lichob\u011B\u017En\xEDk", "rovnob\u011B\u017En\xEDk"], [1, 1])
        ),
        prepona,
        sum("rovnob\u011B\u017En\xEDk obvod")
      )
    },
    obvodRovnobeznikExpanded: {
      deductionTree: deduce(
        deduce(
          obvod,
          ratios(`${agentLabel} obvod`, ["men\u0161\xED lichob\u011B\u017En\xEDk", "rovnob\u011B\u017En\xEDk"], [1, 1])
        ),
        prepona,
        sum("rovnob\u011B\u017En\xEDk obvod")
      )
    }
  };
}
function zahrada() {
  const magnolieL = "magnolie";
  const jablonL = "jablo\u0148";
  const ruzeL = "r\u016F\u017Ee";
  const hortenzieL = "hortenzie";
  const levanduleL = "levandule";
  const bazalkaL = "bazalka";
  const entity = "stupe\u0148";
  const magnoliePlocha = contArea(magnolieL, 20);
  const jablon = cont(jablonL, 105, entity);
  const magnolie = cont(magnolieL, 60, entity);
  const hortenzie = cont(hortenzieL, 30, entity);
  const levandule = cont(levanduleL, 60, entity);
  const bazalka = cont(bazalkaL, 15, entity);
  const celkem = cont("celkem", 360, entity);
  const ruze = deduce(
    celkem,
    deduce(
      jablon,
      magnolie,
      hortenzie,
      levandule,
      bazalka,
      sum("celkem")
    ),
    ctorDifference(ruzeL)
  );
  const plochaCelkem = deduce(
    deduce(
      magnolie,
      celkem,
      ctor("ratio")
    ),
    magnoliePlocha
  );
  return {
    jabloneVsMagnolie: {
      deductionTree: deduce(
        deduce(
          deduce(
            deduce(
              jablon,
              celkem,
              ctor("ratio")
            ),
            plochaCelkem
          ),
          magnoliePlocha
        ),
        ctorBooleanOption(15)
      )
    },
    levanduleABazalkaVsHortenzie: {
      deductionTree: deduce(
        deduce(
          deduce(
            levandule,
            bazalka,
            sum("dohromady")
          ),
          hortenzie,
          ctor("comp-ratio")
        ),
        ctorBooleanOption(1.5)
      )
    },
    ruzePlocha: {
      deductionTree: deduce(
        deduce(
          deduce(
            ruze,
            celkem,
            ctor("ratio")
          ),
          plochaCelkem
        ),
        ctorBooleanOption(30, "smaller")
      )
    }
  };
}
function tabor() {
  const entity = "d\u011Bti";
  const entityBase = "vedouc\xED";
  const deti = cont("t\xE1bor", 80, entity);
  const vedouci = cont("t\xE1bor", 5, entityBase);
  const mladsiLabel = "mlad\u0161\xED d\u011Bti";
  const starsiLabel = "star\u0161\xED d\u011Bti";
  const divkyL = "v\u0161echny d\xEDvky";
  const chlapciL = "v\u0161ichni chlapci";
  const divky = cont(divkyL, "x", entity);
  const chlapci = deduce(
    deti,
    divky,
    ctorDifference(chlapciL)
  );
  return {
    percentPerVedouci: {
      deductionTree: deduce(
        deduce(
          toCont(deduce(
            deti,
            vedouci,
            ctor("rate")
          ), { agent: "d\u011Bti na starost jeden vedouc\xED" }),
          deti,
          ctorPercent()
        ),
        ctorOption("A", 20, { asPercent: true })
      )
    },
    mladsiPercent: {
      deductionTree: deduce(
        deduce(
          deduce(
            compRelative(mladsiLabel, starsiLabel, -1 / 3),
            ctor("invert-comp-ratio")
          ),
          ctor("convert-percent")
        ),
        ctorOption("F", 50, { asPercent: true })
      )
    },
    pocetDivek: {
      deductionTree: deduce(
        deduce(
          deduce(
            deduce(
              deduce(
                divky,
                ratio(divkyL, "d\xEDvky na v\xFDlet", 1 / 2)
              ),
              deduce(
                chlapci,
                ratio(chlapciL, "chlapci na v\xFDlet", 1 / 4)
              ),
              ctorDifference("rozdil")
            ),
            cont("rozdil", 4, entity),
            ctorLinearEquation("po\u010Det d\xEDvek", { entity }, "x")
          ),
          deti,
          ctorPercent()
        ),
        ctorOption("D", 40, { asPercent: true })
      )
    }
  };
}

// src/math/M9C-2025/index.ts
var M9C_2025_default = createLazyMap({
  1: () => porovnani4(),
  6.1: () => nabytek().cenaSkrine,
  6.2: () => nabytek().cenaPostele,
  6.3: () => nabytek().nocniStolek,
  7.1: () => cyklista().klesaniPrumer,
  7.2: () => cyklista().trasa,
  7.3: () => cyklista().dobaStoupani,
  8.1: () => dlazdice().obsah,
  8.2: () => dlazdice().pokoj,
  11.1: () => rodinnyDum().a,
  11.2: () => rodinnyDum().b,
  11.3: () => rodinnyDum().c,
  12: () => hriste(),
  13: () => krychle(),
  14: () => uhly2(),
  15.1: () => kbelik(),
  15.2: () => hrnciri(),
  15.3: () => rybiz()
});
function uhly2() {
  const zadanyUhel = contAngle("XAo~1~", 22, "deg");
  const zadanyUhelStred = contAngle("ASo~2~", 62, "deg");
  const osoveSymetrnyUhel = deduce(
    zadanyUhel,
    compAngle("BAo~1~", "XAo~1~", "axially-symmetric")
  );
  return {
    deductionTree: deduceAs({
      autoColors: true
    })(
      deduce(
        deduce(
          deduce(
            deduce(
              osoveSymetrnyUhel,
              zadanyUhelStred,
              triangleAngle("Ao~2~X")
            ),
            compAngle("o~2~XC", "Ao~2~X", "alternate-interior")
          ),
          deduce(
            deduce(
              deduce(
                zadanyUhelStred,
                compAngle("ASX", "ASo~2~", "supplementary")
              ),
              zadanyUhel,
              triangleAngle("AXo~2~")
            ),
            compAngle("o~2~XB", "AXo~2~", "axially-symmetric")
          ),
          ctorDifference("BXC")
        ),
        contRightAngle(),
        triangleAngle(anglesNames.alpha)
      ),
      ctorOption("C", 34)
    )
  };
}
function porovnani4() {
  const entity = "hmotnost";
  const zadane1 = cont("zadan\xE9 mno\u017Estv\xED", 5, entity, "kg");
  const zadane2 = cont("zadan\xE9 mno\u017Estv\xED", 0.25, entity, "g");
  return {
    deductionTree: deduce(
      deduce(
        zadane1,
        ctorUnit("g")
      ),
      zadane2,
      ctor("comp-ratio")
    )
  };
}
function kbelik() {
  const kbelikLabel = "kbel\xEDk";
  const entity = "bor\u016Fvky";
  const unit = "hrnek";
  const celkem = cont(kbelikLabel, 50, entity, unit);
  return {
    deductionTree: deduce(
      deduce(
        celkem,
        deduce(
          celkem,
          percent(kbelikLabel, "odsyp\xE1no", 46)
        ),
        ctorDifference("zb\xFDv\xE1")
      ),
      ctorExpressionOption("F", "x>25")
    )
  };
}
function nabytek() {
  const postelLabel = "postel";
  const nocniStolekLabel = "no\u010Dn\xED stolek";
  const skrinLabel = "sk\u0159\xED\u0148";
  const entity = "cena";
  const nocniStolek = cont(nocniStolekLabel, "n", entity);
  const skrinVsNocniStolek = deduce(
    compRelative(nocniStolekLabel, skrinLabel, -1 / 2),
    ctor("invert-comp-ratio")
  );
  const postelVsNocniStolek = deduce(
    compRelative(nocniStolekLabel, postelLabel, 1 / 3),
    ctor("invert-comp-ratio")
  );
  return {
    cenaSkrine: {
      deductionTree: deduce(
        nocniStolek,
        skrinVsNocniStolek
      )
    },
    cenaPostele: {
      deductionTree: deduce(
        nocniStolek,
        postelVsNocniStolek
      )
    },
    nocniStolek: {
      deductionTree: deduce(
        deduce(
          last(skrinVsNocniStolek),
          last(postelVsNocniStolek),
          ctorRatios("celkem")
        ),
        cont("celkem", 9e3, entity)
      )
    }
  };
}
function cyklista() {
  const dim2 = dimensionEntity("km");
  const celaTrasaLabel = "cel\xE1 trasa";
  const rovinaLabel = "rovina";
  const stoupaniLabel = "stoup\xE1n\xED";
  const klesaniLabel = "kles\xE1n\xED";
  const entity = "rychlost";
  const unit = "km/h";
  const stoupani = cont(stoupaniLabel, 14, ...dim2.lengths);
  const klesaniRychlost = deduce(
    cont(rovinaLabel, 30, entity, unit),
    compRelativePercent(klesaniLabel, rovinaLabel, 40)
  );
  return {
    klesaniPrumer: {
      deductionTree: klesaniRychlost
    },
    trasa: {
      deductionTree: deduce(
        deduce(
          deduce(
            ratio(celaTrasaLabel, rovinaLabel, 1 / 3),
            deduce(
              compRatio(klesaniLabel, celaTrasaLabel, -5),
              ctor("ratio")
            ),
            sum("rovina a kles\xE1n\xED")
          ),
          ctorComplement(stoupaniLabel)
        ),
        stoupani
      )
    },
    dobaStoupani: {
      deductionTree: deduce(
        deduce(
          stoupani,
          deduce(
            compRelative(stoupaniLabel, klesaniLabel, -1 / 2),
            last(klesaniRychlost)
          ),
          evalFormulaAsCont(formulaRegistry.speed, (x) => x.t, `doba ${klesaniLabel}`, { entity: "\u010Das", unit: "h" }, { asRatio: true })
        ),
        ctorUnit("min")
      )
    }
  };
}
function dlazdice() {
  const dim2 = dimensionEntity();
  const polomer = contLength("polom\u011Br", 5);
  const entity = "kruh";
  const vzorLabel = "dla\u017Edice";
  const ctverec2 = contLength(vzorLabel, 40);
  const malyKruh = rate("pokoj", 4, "kruh", vzorLabel);
  const velkyKruh = rate("pokoj", 1, "kruh", vzorLabel);
  const pocetDlazdic = deduce(
    deduce(
      deduce(
        contLength("\u0161\xED\u0159ka pokoje", 2, "m"),
        ctorUnit("cm")
      ),
      ctverec2,
      ctor("quota")
    ),
    deduce(
      deduce(
        contLength("d\xE9lka pokoje", 3.2, "m"),
        ctorUnit("cm")
      ),
      ctverec2,
      ctor("quota")
    ),
    productCombine("pokoj", { entity: vzorLabel })
  );
  return {
    obsah: {
      deductionTree: deduce(
        deduce(
          polomer,
          circleArea("obsah kruhu")
        ),
        ctorRound()
      )
    },
    pokoj: {
      deductionTree: deduce(
        deduce(
          pocetDlazdic,
          malyKruh
        ),
        deduce(
          last(pocetDlazdic),
          velkyKruh
        ),
        ctorDifference("rozd\xEDl")
      )
    }
  };
}
function rodinnyDum() {
  const entity = "n\xE1v\u0161t\u011Bvn\xEDk";
  const dospelyCelkem = cont("dosp\u011Bl\xFD", 80 + 60 + 70 + 90 + 100, "n\xE1v\u0161t\u011Bvn\xEDk");
  const detiCelkem = cont("d\u011Bti", 30 + 10 + 30 + 50 + 40, "n\xE1v\u0161t\u011Bvn\xEDk");
  return {
    a: {
      deductionTree: deduce(
        deduceAs("prvn\xED 3 m\u011Bs\xEDce")(
          cont("dosp\u011Bl\xFD", 80 + 60 + 70, "n\xE1v\u0161t\u011Bvn\xEDk"),
          cont("d\u011Bti", 30 + 10 + 30, "n\xE1v\u0161t\u011Bvn\xEDk"),
          ctor("comp-ratio")
        ),
        ctorBooleanOption(3)
      )
    },
    b: {
      deductionTree: deduce(
        deduceAs("cel\xE1 sez\xF3na")(
          dospelyCelkem,
          cont("dosp\u011Bl\xFD", 5, "m\u011Bs\xEDc"),
          ctor("rate")
        ),
        ctorBooleanOption(80)
      )
    },
    c: {
      deductionTree: deduce(
        deduceAs("cel\xE1 sez\xF3na")(
          detiCelkem,
          deduce(
            dospelyCelkem,
            detiCelkem,
            sum("celkem")
          ),
          ctorPercent()
        ),
        ctorBooleanOption(40, "closeTo", { asPercent: true })
      )
    }
  };
}
function hriste() {
  const entity = "kroky";
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            cont("3.\xFAsek", 50, entity),
            cont("1.\xFAsek", 30, entity),
            sum("del\u0161\xED odv\u011Bsna")
          ),
          cont("p\u0159epona", 100, entity),
          pythagoras("p\u0159epona", ["krat\u0161\xED odv\u011Bsna", "del\u0161\xED odv\u011Bsna"])
        ),
        cont("2.\xFAsek", 35, entity),
        sum("posledn\xED \xFAsek")
      ),
      ctorOption("D", 95)
    )
  };
}
function krychle() {
  const dim2 = dimensionEntity();
  const agent = "krychle";
  const entity = "b\xEDl\xFD \u010Dtvere\u010Dek";
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            deduce(
              contArea(agent, 480),
              cont(agent, 6, "st\u011Bna"),
              ctor("rate")
            ),
            cont(agent, 20, entity),
            ctor("rate")
          ),
          evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.a, "\u010Dtvere\u010Dek", dim2.length)
        ),
        counter("\u010Dtvere\u010Dek", 5),
        product("strana krychle")
      ),
      ctorOption("B", 10)
    )
  };
}
function hrnciri() {
  const P2 = "Petr";
  const R = "Radim";
  const S = "Sl\xE1vek";
  const T = "Tom\xE1\u0161";
  const entity = "hrnek";
  const celkem = cont("celkem", 240, entity);
  const PvsR = compRelative(P2, R, -1 / 2);
  const SvsR = compRelativePercent(S, R, -25);
  const TvsR = compRelativePercent(T, R, -25);
  const radim = deduce(
    deduce(
      PvsR,
      SvsR,
      TvsR,
      ctorRatios("celkem")
    ),
    celkem
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(radim, TvsR),
        deduce(last(radim), PvsR)
      ),
      ctorOption("B", 20)
    )
  };
}
function rybiz() {
  const entity = "hrnek";
  const babickaVsJitka = compRelative("babi\u010Dka", "Jitka", 1 / 2);
  const maminkaVsBabicka = deduce(
    compRatio("maminka", "Jitka", 2),
    babickaVsJitka
  );
  const babicka = deduce(
    maminkaVsBabicka,
    comp("babi\u010Dka", "maminka", -2, entity)
  );
  return {
    deductionTree: deduce(
      deduce(
        babicka,
        deduce(last(babicka), maminkaVsBabicka),
        deduce(last(babicka), babickaVsJitka),
        sum("dohromady")
      ),
      ctorOption("A", 18)
    )
  };
}

// src/ctedu/2026-02-24/index.ts
var __default8 = createLazyMap({
  1: () => tabor2(),
  2: () => organizatoriPercent(),
  5.1: () => uhly().alfa,
  5.2: () => uhly().beta,
  5.3: () => uhly().gamma,
  6.1: () => rodinnyDum().a,
  6.2: () => rodinnyDum().b,
  6.3: () => rodinnyDum().c,
  7.1: () => zahrada().jabloneVsMagnolie,
  7.2: () => zahrada().levanduleABazalkaVsHortenzie,
  7.3: () => zahrada().ruzePlocha,
  8: () => uhelAlfa()
});
function tabor2() {
  const entity = "d\u011Bti";
  const entityBase = "vedouc\xED";
  const deti = cont("t\xE1bor", 80, entity);
  const vedouci = cont("t\xE1bor", 5, entityBase);
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deti,
          vedouci,
          ctor("rate")
        ),
        deti,
        ctorPercent()
      ),
      ctorOption("A", 20, { asPercent: true })
    )
  };
}

// src/ctedu/2026-03-03/index.ts
var __default9 = createLazyMap({
  1.1: () => zahon().obvod,
  1.2: () => zahon().rozdilPocetRostlin,
  1.3: () => zahon().nejmensiPocetCerveneKvetoucich,
  2: () => pravouhlyLichobeznik().obvodRovnobeznikExpanded,
  3: () => tabor().mladsiPercent,
  4.1: () => salaty().druhyDenTrzba,
  4.2: () => salaty().druhyDenVyrazSPromenou,
  4.3: () => salaty().pocetSalatu
});

// src/ctedu/2026-03-10/index.ts
var __default10 = createLazyMap({
  1: () => procento(),
  3.1: () => mozaika().a,
  3.2: () => mozaika().b,
  3.3: () => mozaika().c,
  4.1: () => symboly().plus,
  4.2: () => symboly().dohromady,
  4.3: () => symboly().hvezdicka
});
function procento() {
  return {
    deductionTree: deduce(
      deduce(
        cont("\u010D\xE1st", 1080, "\u010Das", "min"),
        ctorUnit("h")
      ),
      cont("celek", 24, "\u010Das", "h"),
      ctorPercent()
    )
  };
}
function mozaika() {
  const entitySloupec = "sloupc\u016F";
  const entityRadek = "\u0159\xE1dk\u016F";
  const obrazec12 = "mozaika s 12 \u0159adami";
  const korekce = "korekce okraje";
  const sedeCtverce = "\u0161ed\xE9 \u010Dtverce";
  const bileCtverce = "b\xEDl\xE9 \u010Dtverce";
  const ctverec2 = "\u010Dtverec";
  const okraje = "mozaika - okraje";
  const mozajka = "mozaika";
  const kratsiStranaQuota = deduce(
    deduce(
      cont(okraje, 70, bileCtverce),
      cont("korekce - rohy", 4, bileCtverce),
      ctorDifference(okraje)
    ),
    cont(okraje, 4, "strana"),
    ctorQuota(okraje, entitySloupec)
  );
  const kratsiStrana = deduce(
    last(kratsiStranaQuota),
    ctorQuotaQuantity("krat\u0161\xED strana")
  );
  return {
    a: {
      deductionTree: deduce(
        deduce(
          cont(obrazec12, 12, entitySloupec),
          cont(korekce, 2, entitySloupec),
          ctorDifference(obrazec12)
        ),
        deduce(
          cont(obrazec12, 13, entityRadek),
          cont(korekce, 2, entityRadek),
          ctorDifference(obrazec12)
        ),
        productCombine(obrazec12, { entity: sedeCtverce })
      )
    },
    b: {
      deductionTree: deduce(
        deduce(
          kratsiStranaQuota,
          ctorQuotaQuantity("krat\u0161\xED strana")
        ),
        deduce(
          last(kratsiStrana),
          deduceAs("2 zbyl\xE9 b\xEDl\xE9 \u010Dtverce odpov\xEDd\xE1j\xED 1 + 1 pro del\u0161\xED stranu")(
            deduce(
              last(kratsiStranaQuota),
              ctorRestQuantity("zbytek")
            ),
            ...halfProduct("zbytek")
          ),
          sum("del\u0161\xED strana")
        ),
        productCombine(okraje, { entity: sedeCtverce })
      )
    },
    c: {
      deductionTree: deduce(
        cont([mozajka, "celkem"], 380, ctverec2),
        deduceAs("Hled\xE1me dv\u011B \u010D\xEDsla vedle sebe (\u0159ady a sloupce), jejich\u017E sou\u010Din je 380.")(
          deduce(
            cont(mozajka, 19, entitySloupec),
            cont(korekce, 2, entitySloupec),
            ctorDifference(mozajka)
          ),
          deduce(
            cont(mozajka, 20, entityRadek),
            cont(korekce, 2, entityRadek),
            ctorDifference(mozajka)
          ),
          productCombine([mozajka, sedeCtverce], { entity: ctverec2 })
        ),
        ctorDifference(mozajka)
      )
    }
  };
}
function symboly() {
  const entity = "symbol";
  const entityBase = "p\xEDpnut\xED";
  const plusAgent = "lich\xE9";
  const kratAgent = "sud\xE9";
  const hvezdaAgent = "hv\u011Bzdi\u010Dka";
  const plusRate = rate(plusAgent, 2, entity, entityBase);
  const kratRate = rate(kratAgent, 2, entity, entityBase);
  const pipaniHvezdaRate = rate(hvezdaAgent, 3, entityBase, entity);
  const pipnuti11 = "obrazovka p\u0159i 11. p\xEDpnut\xED";
  const pipnuti90 = "obrazovka p\u0159i 90. p\xEDpnut\xED";
  const symbolHvezda9 = "obrazovka s 9 hv\u011Bzdi\u010Dkami";
  return {
    plus: {
      deductionTree: deduce(
        deduce(
          cont([pipnuti11, plusAgent], 6, entityBase),
          plusRate
        ),
        cont([pipnuti11, hvezdaAgent], 3, entity),
        ctorDifference(pipnuti11)
      )
    },
    dohromady: {
      deductionTree: deduce(
        deduce(
          deduce(
            cont([pipnuti90, plusAgent], 45, entityBase),
            plusRate
          ),
          deduce(
            cont([pipnuti90, kratAgent], 45, entityBase),
            kratRate
          ),
          sum(`${pipnuti90}, ${plusAgent} a ${kratAgent}`)
        ),
        cont([pipnuti11, hvezdaAgent], 30, entity),
        ctorDifference(pipnuti90)
      )
    },
    hvezdicka: {
      deductionTree: deduce(
        deduce(
          toCont(
            deduce(
              deduce(
                cont([symbolHvezda9, hvezdaAgent], 9, entity),
                pipaniHvezdaRate
              ),
              cont(kratAgent, 2, entityBase),
              ctor("quota")
            ),
            { agent: kratAgent, entity: { entity: entityBase } }
          ),
          kratRate
        ),
        cont(hvezdaAgent, 9, entity),
        ctorDifference(kratAgent)
      )
    }
  };
}

// src/ctedu/2026-03-17/index.ts
var __default11 = createLazyMap({
  1: () => vypocet3(),
  4.1: () => les().zajici,
  4.2: () => les().divocaci,
  5.1: () => vylet().a,
  5.2: () => vylet().b,
  5.3: () => vylet().c,
  6: () => rozdeleniObdelniku()
});
function vypocet3() {
  return {
    deductionTree: deduce(
      contAngle("1. \xFAhel", 12, "arcmin"),
      deduce(
        deduce(
          contAngle("2. \xFAhel", 6),
          ctorUnit("arcmin")
        ),
        contAngle("2. \xFAhel", 24, "arcmin"),
        sum("2. \xFAhel")
      ),
      ctor("comp-ratio")
    ),
    convertToTestedValue: (value) => 1 / value.ratio
  };
}
function les() {
  const entityPrase = "divo\u010D\xE1k";
  const entityZajic = "zaj\xEDc";
  const predSezonouPrase = cont(["p\u0159ed sez\xF3nou"], "x", entityPrase);
  const poSezoneZajic = deduce(
    deduce(
      predSezonouPrase,
      compRatio(entityPrase, entityZajic, 3)
    ),
    cont("zast\u0159eleno", 12, entityZajic),
    ctorDifference("po sez\xF3n\u011B")
  );
  const zastrelono = cont("zast\u0159eleno", 15, entityPrase);
  const poSezoneDivocak = deduce(
    predSezonouPrase,
    zastrelono,
    ctorDifference("po sez\xF3n\u011B")
  );
  return {
    zajici: {
      deductionTree: poSezoneZajic
    },
    divocaci: {
      deductionTree: deduce(
        deduce(
          last(poSezoneZajic),
          deduce(
            last(poSezoneDivocak),
            compRatio(entityPrase, entityZajic, 6)
          ),
          ctorLinearEquation("p\u0159ed sez\xF3nou", { entity: entityPrase }, "x")
        ),
        zastrelono,
        ctorDifference("po sez\xF3n\u011B")
      )
    }
  };
}
function vylet() {
  const entityMinutes = { entity: "doba", unit: "min" };
  const doba = cont("celkem doba v\xFDletu", 291, entityMinutes.entity, entityMinutes.unit);
  const zdrzeni = cont("zdr\u017Een\xED", 90, entityMinutes.entity, entityMinutes.unit);
  const cistaDoba = deduce(
    doba,
    zdrzeni,
    ctorDifference("doba cesty")
  );
  const cestaParts = ratios("doba cesty", ["cesta do cukr\xE1rny", "cesta zp\u011Bt"], [2, 1]);
  const cestaTam = deduce(
    cistaDoba,
    cestaParts,
    nthPart("cesta do cukr\xE1rny")
  );
  const cestaZpet = deduce(
    last(cistaDoba),
    cestaParts,
    nthPart("cesta zp\u011Bt")
  );
  return {
    a: {
      deductionTree: deduce(
        cestaTam,
        ctorBooleanOption(120, "smaller")
      )
    },
    b: {
      deductionTree: deduce(
        cestaZpet,
        ctorBooleanOption(67)
      )
    },
    c: {
      deductionTree: deduce(
        deduce(
          contLength("cesta zp\u011Bt", 32, "km"),
          deduce(cestaZpet, ctorUnit("h")),
          evalFormulaAsCont(formulaRegistry.speed, (x) => x.v, "pr\u016Fm\u011Brn\xE1 rychlost", { entity: "rychlost", unit: "km/h" })
        ),
        ctorBooleanOption(16, "smaller")
      )
    }
  };
}
function rozdeleniObdelniku() {
  const dim2 = dimensionEntity();
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          contLength("obvod ABCD", 72),
          cont("obvod ABCD", 6, "strana"),
          ctor("rate")
        ),
        evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.S, "obsah", dim2.area)
      ),
      ctorOption("D", 144)
    )
  };
}

// src/ctedu/2026-03-24/index.ts
var __default12 = createLazyMap({
  1: () => obdelnik3(),
  3.1: () => kinoSal().a,
  3.2: () => kinoSal().b,
  3.3: () => kinoSal().c,
  4: () => pizza(),
  5: () => krychle2(),
  6: () => uhel(),
  7: () => kava()
});
function obdelnik3() {
  const dim2 = dimensionEntity();
  const delka = contLength("d\xE9lka", 15);
  return {
    deductionTree: deduce(
      delka,
      deduce(
        deduce(
          contArea("obd\xE9ln\xEDk", 1.05, "dm2"),
          ctorUnit("cm2")
        ),
        delka,
        evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, (x) => x.b, "\u0161\xED\u0159ka", dim2.length)
      )
    )
  };
}
function kinoSal() {
  const entity = "cena";
  const entityBase = "l\xEDstek";
  const triListkyCena = cont("2D kino", "x", entity);
  const triListky = cont("2D kino", 3, entityBase);
  const kino2DRate = deduce(
    triListkyCena,
    triListky,
    ctor("rate")
  );
  const dvaListkyCena = cont("3D kino", "x", entity);
  const kino3DRate = deduce(
    dvaListkyCena,
    cont("3D kino", 2, entityBase),
    ctor("rate")
  );
  return {
    a: {
      deductionTree: kino2DRate
    },
    b: {
      deductionTree: deduce(
        kino3DRate,
        cont("3D kino", 5, entityBase)
      )
    },
    c: {
      deductionTree: deduce(
        deduce(
          deduce(
            deduce(
              kino2DRate,
              cont("2D kino", 4, entityBase)
            ),
            deduce(
              kino3DRate,
              cont("3D kino", 3, entityBase)
            ),
            sum("celkem")
          ),
          cont("celkem", 510, entity),
          ctorLinearEquation("2D kino", { entity }, "x")
        ),
        triListky,
        ctor("rate")
      )
    }
  };
}
function pizza() {
  const dim2 = dimensionEntity();
  const polomer = deduce(
    contLength("pr\u016Fm\u011Br", 20),
    ...halfProduct("polom\u011Br")
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            deduce(
              polomer,
              evalFormulaAsCont(formulaRegistry.circumReference.circle, (x) => x.o, "pizza", dim2.length)
            ),
            cont("pizza", 8, "kousek"),
            ctor("rate")
          ),
          last(polomer),
          last(polomer),
          sum("obvod pizza kousek")
        ),
        ctorRound()
      ),
      ctorOption("B", 28)
    )
  };
}
function krychle2() {
  const dim2 = dimensionEntity();
  const hranaKrychle = contLength("hrana krychle", 12);
  const kratsiStranKvadr = deduce(
    hranaKrychle,
    ...thirdProduct("nejkrat\u0161\xED strana kv\xE1dr")
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          kratsiStranKvadr,
          hranaKrychle,
          hranaKrychle,
          evalFormulaAsCont(formulaRegistry.surfaceArea.cuboid, (x) => x.S, "kv\xE1dr", dim2.area)
        ),
        ctorUnit("dm2")
      ),
      ctorOption("D", 4.8)
    )
  };
}
function uhel() {
  const dopoctenyTroj = deduce(
    contAngle("vrcholov\xFD", 43),
    deduce(
      contAngle("zn\xE1m\xFD \xFAhel", 58),
      compAngle("zn\xE1m\xFD \xFAhel", "B", "opposite")
    ),
    triangleAngle("C")
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          dopoctenyTroj,
          compAngle("C", anglesNames.beta, "supplementary")
        ),
        deduce(
          last(dopoctenyTroj),
          compAngle("C", anglesNames.alpha, "alternate-interior")
        )
      ),
      ctorOption("A", 22)
    )
  };
}
function kava() {
  const entity = { entity: "cena", unit: "K\u010D" };
  const entityBase = { entity: "balen\xED" };
  return {
    deductionTree: deduce(
      deduce(
        rate("luxusn\xED k\xE1va", 400, entity, entityBase),
        compRelative("luxusn\xED k\xE1va", "standardn\xED k\xE1va", 1 / 4)
      ),
      cont("standardn\xED k\xE1va", 2, entityBase.entity)
    )
  };
}

// src/ctedu/2026-03-31/index.ts
var __default13 = createLazyMap({
  4.1: () => bazen3().litry,
  4.2: () => bazen3().milimetry,
  6.1: () => finacniMatika2().vraceno,
  6.2: () => finacniMatika2().urokPoDani,
  6.3: () => finacniMatika2().cena
});
function bazen3() {
  const dim2 = dimensionEntity();
  const obsahDna = deduce(
    contLength("baz\xE9n", 4, "m"),
    contLength("baz\xE9n", 2.5, "m"),
    evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, (x) => x.S, "dno", dimensionEntity("m").area)
  );
  const vyska = contLength("baz\xE9n", 2);
  const obsahDnaVCm = deduce(
    obsahDna,
    ctorUnit("cm2")
  );
  const obsahDnaVLitrech = deduce(
    deduce(
      obsahDnaVCm,
      vyska,
      productCombine("baz\xE9n", dim2.volume)
    ),
    ctorUnit("l")
  );
  return {
    litry: {
      deductionTree: obsahDnaVLitrech
    },
    milimetry: {
      deductionTree: deduce(
        deduce(
          deduce(
            last(obsahDnaVLitrech),
            vyska,
            ctor("rate")
          ),
          contVolume("p\u0159ibylo", 300, "l")
        ),
        ctorUnit("mm")
      )
    }
  };
}
function finacniMatika2() {
  const entity = "K\u010D";
  const pujckaLabel = "vyp\u016Fj\u010Den\xE1 \u010D\xE1stka";
  const vkladLabel = "vklad";
  const urokLabel = "\xFArok";
  const srazkovaDan = percent(urokLabel, "da\u0148", 15);
  const pujcka = cont(pujckaLabel, 18e3, entity);
  const vklad = cont(vkladLabel, 8e5, entity);
  const urokKeVkladu = deduce(
    vklad,
    percent(vkladLabel, urokLabel, 3)
  );
  return {
    vraceno: {
      deductionTree: deduce(
        deduce(
          deduce(
            pujcka,
            percent(pujckaLabel, urokLabel, 12)
          ),
          pujcka,
          sum("vr\xE1cen\xE1 \u010D\xE1stka")
        ),
        ctorOption("B", 20160)
      )
    },
    urokPoDani: {
      deductionTree: deduce(
        deduce(
          urokKeVkladu,
          deduce(
            last(urokKeVkladu),
            srazkovaDan
          ),
          ctorDifference("\xFArok po ode\u010Dten\xED dan\u011B")
        ),
        ctorOption("D", 20400)
      )
    },
    cena: {
      deductionTree: deduce(
        deduce(
          deduce(
            cont(["notebook", "na za\u010D\xE1tku"], 25e3, entity),
            compRelativePercent("pot\xE9", "na za\u010D\xE1tku", -15)
          ),
          compRelativePercent("nov\u011B", "pot\xE9", 10)
        ),
        ctorOption("F", "jin\xFD v\xFDsledek")
      )
    }
  };
}

// src/ctedu/2026-04-07/index.ts
var __default14 = createLazyMap({
  1: () => stupne(),
  2: () => papir(),
  3.1: () => cesta().rozdil,
  3.2: () => cesta().doba,
  4.1: () => obdelnik4().delka,
  4.2: () => obdelnik4().milimetry,
  5: () => miska(),
  6: () => taborSporty(),
  7: () => stanekRuzi()
});
function stupne() {
  return {
    deductionTree: deduce(
      contAngle("\u010D\xE1st", 18, "arcmin"),
      deduce(
        contAngle("celek", 10),
        ctorUnit("arcmin")
      ),
      ctorPercent()
    )
  };
}
function papir() {
  const dim2 = dimensionEntity();
  return {
    deductionTree: deduce(
      deduce(
        contLength("\u0161\xED\u0159ka", 80),
        contLength("d\xE9lka", 208),
        gcd("nejv\u011Bt\u0161\xED mo\u017En\xFD \u010Dtverec", ...dim2.lengths)
      ),
      evalFormulaAsCont(formulaRegistry.circumReference.square, (x) => x.o, "\u010Dtverec", dim2.length)
    )
  };
}
function cesta() {
  const dim2 = dimensionEntity("m");
  const max2 = contLength("Max", 200, "m");
  const igor = deduce(
    deduce(
      max2,
      ...quaterProduct("polom\u011Br")
    ),
    evalFormulaAsCont(formulaRegistry.circumReference.circle, (x) => x.o, "Igor", dim2.length)
  );
  return {
    rozdil: {
      deductionTree: deduce(
        igor,
        max2
      )
    },
    doba: {
      deductionTree: deduce(
        deduce(
          last(igor),
          rate("Igor", 120, dim2.length, { entity: "\u010Das", unit: "min" })
        ),
        ctorUnit("s")
      )
    }
  };
}
function obdelnik4() {
  const dim2 = dimensionEntity();
  const stranaCtverce = deduce(
    contArea("\u010Dtverec", 81),
    evalFormulaAsCont(formulaRegistry.surfaceArea.square, (x) => x.a, "\u010Dtverec", dim2.length)
  );
  const delka = deduce(
    stranaCtverce,
    cont("obd\xE9ln\xEDk", 6, "\u010Dtverec"),
    product("obd\xE9ln\xEDk, d\xE9lka", [], dim2.length)
  );
  const sirka = deduce(
    last(stranaCtverce),
    cont("obd\xE9ln\xEDk", 2, "\u010Dtverec"),
    product("obd\xE9ln\xEDk, \u0161\xED\u0159ka", [], dim2.length)
  );
  return {
    delka: {
      deductionTree: delka
    },
    milimetry: {
      deductionTree: deduce(
        deduce(
          last(stranaCtverce),
          evalFormulaAsCont(formulaRegistry.circumReference.square, (x) => x.o, "\u010Dtverec", dim2.length)
        ),
        deduce(
          last(delka),
          last(delka),
          sirka,
          last(sirka),
          sum("obd\xE9ln\xEDk")
        ),
        ctorRatios("pom\u011Br", { useBase: true })
      )
    }
  };
}
function miska() {
  const entity = "kuli\u010Dka";
  const rozdil = "rozd\xEDl";
  const cerneNavic = toPredicate(deduce(
    cont(["celkem", "\u010Dern\xE9 nav\xEDc"], 6, entity),
    ratio("celkem", "t\u0159etina", 1 / 3)
  ), (node) => comp("\u010Dern\xE9", "b\xEDl\xE9", node.quantity, entity));
  const bila = deduce(
    cont(rozdil, 12, entity),
    cerneNavic,
    ctor("comp-part-eq")
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          bila,
          ratio("celkem", "b\xEDl\xE9", 1 / 3)
        ),
        last(bila),
        ctorDifference("zbylo b\xEDl\xE9")
      ),
      ctorOption("B", 10)
    )
  };
}
function taborSporty() {
  const entity = "d\u011Bt\xED";
  const celkem = cont("celkem", 180, entity);
  const fotbal = deduce(
    celkem,
    ratio("celkem", "fotbal", 1 / 3)
  );
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          celkem,
          fotbal,
          ctorDifference("jen tenis")
        ),
        deduce(
          last(fotbal),
          ratio("fotbal", "oba sporty", 1 / 2)
        ),
        sum("tenis")
      ),
      ctorOption("D", 150)
    )
  };
}
function stanekRuzi() {
  const entity = "r\u016F\u017Ee";
  const celkem = cont("celkem", 540, entity);
  const bile = deduce(
    cont("celkem", 540, entity),
    compRelativePercent("modr\xE9", "b\xEDl\xE9", -20)
  );
  return {
    deductionTree: deduce(
      deduce(
        bile,
        deduce(
          celkem,
          last(bile),
          ctorDifference("modr\xE9")
        )
      ),
      ctorOption("A", 60)
    )
  };
}

// src/ctedu/2026-11-03/index.ts
var __default15 = createLazyMap({
  2: () => drevorubci(),
  5.1: () => rozdeleniKvadr().prvni,
  5.2: () => rozdeleniKvadr().druha,
  6.1: () => percentExample().dorty,
  6.2: () => percentExample().znamky,
  6.3: () => percentExample().sklad,
  7.1: () => letniTabor().prvni,
  7.2: () => letniTabor().druha,
  7.3: () => letniTabor().treti
});
function drevorubci() {
  const entity = "les";
  const entityTime = "doba";
  const entityOsoba = "d\u0159evorubci";
  return {
    deductionTree: deduce(
      deduce(
        deduce(
          deduce(
            cont("nov\u011B", 1, entity),
            cont("hypoteticky", 0.5, entity),
            ctor("comp-ratio")
          ),
          proportion(false, [entity, entityTime])
        ),
        cont([["hypoteticky", entityOsoba].join(), "hypoteticky"], 14, entityTime)
      ),
      deduce(
        compRatio("nov\u011B", ["hypoteticky", entityOsoba].join(), 2),
        proportion(true, [entityOsoba, entityTime])
      )
    )
  };
}
function rozdeleniKvadr() {
  const dim2 = dimensionEntity();
  const delka = contLength(["hranol", "podstava"], 16);
  const sirka = contLength(["hranol", "\u0161\xED\u0159ka"], 6);
  const vyska = contLength(["hranol", "v\xFD\u0161ka"], 10);
  const hranol2 = "trojbok\xFD hranol";
  const smallLargerSiteAgent = [hranol2, "podstava", "del\u0161\xED"].join();
  const smallLargerSite = deduce(
    delka,
    ...halfProduct(smallLargerSiteAgent)
  );
  const smallSmallerSiteAgent = [hranol2, "podstava", "krat\u0161\xED"].join();
  const smallSmallerSite = contLength(smallSmallerSiteAgent, 6);
  const podstava = deduce(
    delka,
    sirka,
    evalFormulaAsCont(formulaRegistry.surfaceArea.triangle, (x) => x.S, [hranol2, "podstava"], dim2.area)
  );
  return {
    prvni: {
      deductionTree: deduce(
        deduce(
          smallLargerSite,
          smallSmallerSite,
          evalFormulaAsCont(formulaRegistry.surfaceArea.triangle, (x) => x.S, hranol2, dim2.area)
        ),
        vyska,
        evalFormulaAsCont(formulaRegistry.volume.baseArea, (x) => x.V, hranol2, dim2.volume)
      )
    },
    druha: {
      deductionTree: deduce(
        deduce(
          delka,
          vyska,
          evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, (x) => x.S, [hranol2, "bok"], dim2.area)
        ),
        deduce(
          podstava,
          ...doubleProduct([hranol2, "2 x podstava"].join())
        ),
        deduce(
          deduce(
            deduce(
              last(smallLargerSite),
              smallSmallerSite,
              pythagoras([hranol2, "p\u0159epona"].join(), [smallSmallerSiteAgent, smallLargerSiteAgent])
            ),
            vyska,
            evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, (x) => x.S, [hranol2, "bok"], dim2.area)
          ),
          ...doubleProduct([hranol2, "2 x bok"].join())
        ),
        sum(hranol2)
      )
    }
  };
}
function percentExample() {
  const entity = "dort";
  const entityZnamky = "zn\xE1mky";
  return {
    dorty: {
      deductionTree: deduce(
        deduce(
          deduce(
            cont("leden", 200, entity),
            compRelativePercent("\xFAnor", "leden", 10)
          ),
          compRelativePercent("b\u0159ezen", "\xFAnor", 10)
        ),
        ctorOption("F", "jin\xFD v\xFDsledek")
      )
    },
    znamky: {
      deductionTree: deduce(
        deduce(
          cont("Kl\xE1ra", 200, entityZnamky),
          compRelative("Kl\xE1ra", "Ale\u0161", -1 / 5)
        ),
        ctorOption("E", 250)
      )
    },
    sklad: {
      deductionTree: deduce(
        deduce(
          deduce(
            cont(["neprod\xE1no", "sklad A"], 88, entityZnamky),
            deduce(
              percent("celkem", "prod\xE1no", 20),
              ctorComplement("neprod\xE1no")
            )
          ),
          ...doubleProduct("oba sklady")
        ),
        ctorOption("B", 220)
      )
    }
  };
}
function letniTabor() {
  const entity = "d\xEDt\u011B";
  const entityBase = "jednotka grafu";
  const lukostrelbaLabel = "lukost\u0159elba";
  const lezeniLabel = "lezen\xED na st\u011Bn\u011B";
  const kanoeLabel = "j\xEDzda na k\xE1no\xEDch";
  const chlapci = "chlapci";
  const divky = "d\xEDvky";
  const lukostrelbaM = cont([lukostrelbaLabel, chlapci], 6, entityBase);
  const lukostrelbaD = cont([lukostrelbaLabel, divky], 5, entityBase);
  const lezeniM = cont([lezeniLabel, chlapci], 3, entityBase);
  const kanoeM = cont([kanoeLabel, chlapci], 3, entityBase);
  const kanoeD = cont([kanoeLabel, divky], 4, entityBase);
  const chlapciDeltaLabel = `rozd\xEDl chlapci ${lukostrelbaLabel} a ${kanoeLabel}`;
  const jednotka = deduce(
    cont(chlapciDeltaLabel, 9, entity),
    deduce(
      lukostrelbaM,
      kanoeM,
      ctorDifference(chlapciDeltaLabel)
    ),
    ctorRate(["graf"])
  );
  const pocetChapcu = deduce(
    deduce(
      lukostrelbaM,
      lezeniM,
      kanoeM,
      sum(chlapci)
    ),
    jednotka
  );
  const pomer = ratios("pom\u011Br", [chlapci, divky], [4, 3]);
  const pocetDivek = deduce(
    last(pocetChapcu),
    pomer,
    nthPart(divky)
  );
  return {
    prvni: {
      deductionTree: deduce(
        lukostrelbaM,
        lukostrelbaD,
        ctorComparePercent()
      )
    },
    druha: {
      deductionTree: pocetChapcu
    },
    treti: {
      deductionTree: deduce(
        deduce(
          kanoeD,
          last(jednotka)
        ),
        pocetDivek,
        ctorRatio("ratio")
      )
    }
  };
}

// src/ctedu/word-problems.ts
var word_problems_default = createLazyMap({
  "2026-01-06": () => __default,
  "2026-01-13": () => __default2,
  "2026-01-20": () => __default3,
  "2026-01-27": () => __default4,
  "2026-02-03": () => __default5,
  "2026-02-10": () => __default6,
  "2026-02-17": () => __default7,
  "2026-02-24": () => __default8,
  "2026-03-03": () => __default9,
  "2026-03-10": () => __default10,
  "2026-03-17": () => __default11,
  "2026-03-24": () => __default12,
  "2026-03-31": () => __default13,
  "2026-04-07": () => __default14,
  "2026-11-03": () => __default15
});
export {
  word_problems_default as default,
  formatPredicate,
  formatSequencePattern,
  inferenceRuleWithQuestion2 as inferenceRuleWithQuestion
};
/*!
 Based on ndef.parser, by Raphael Graf(r@undefined.ch)
 http://www.undefined.ch/mparser/index.html

 Ported to JavaScript and modified by Matthew Crumley (email@matthewcrumley.com, http://silentmatt.com/)

 You are free to use and modify this code in anyway you find useful. Please leave this comment in the code
 to acknowledge its original source. If you feel like it, I enjoy hearing about projects that use my code,
 but don't feel like you have to let me know or ask permission.
*/
