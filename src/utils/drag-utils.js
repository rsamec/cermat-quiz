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
function isQuantityPredicate(value) {
  return ["cont", "comp", "transfer", "rate", "comp-diff", "transfer", "rate-quota", "quota", "delta"].includes(value.kind);
}
function isRatioPredicate(value) {
  return ["ratio", "comp-ratio"].includes(value.kind);
}
function isRatePredicate(value) {
  return value.kind === "rate";
}
function isQuotaPredicate(value) {
  return value.kind === "quota";
}
function convertToExpression(expectedValue, compareTo, expectedValueOptions, variable = "x") {
  const convertedValue = Array.isArray(expectedValue) ? expectedValue : expectedValueOptions.asFraction ? helpers.convertToFraction(expectedValue) : expectedValueOptions.asPercent ? expectedValue / 100 : expectedValue;
  const toCompare = (comp) => `${variable} ${comp} ${convertedValue}`;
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
function inferConvertRatioCompareToTwoPartRatioRule(b, a, last) {
  const tempResult = convertRatioCompareToTwoPartRatioRule(b, a);
  if (!isNumber(b.ratio) || !areNumbers(tempResult.ratios)) {
    throw "convertToPartToPartRatios does not support expressions";
  }
  const result = {
    ...tempResult,
    ratios: last != null ? ratiosToBaseForm(tempResult.ratios) : tempResult.ratios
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
function inferConvertRatioCompareToRatiosRule(arr, a, last) {
  const numbers = arr.map((d) => d.ratio);
  const tempResult = convertRatioCompareToRatiosRule(arr, a);
  if (!areNumbers(numbers) || !areNumbers(tempResult.ratios)) {
    throw "convertRatioCompareToRatiosRule does not support expressions";
  }
  const result = {
    ...tempResult,
    ratios: last != null ? ratiosToBaseForm(tempResult.ratios) : tempResult.ratios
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
function ratioCompareRule(a, b, nthPart) {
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
  } else if (b.agentA == nthPart?.agent) {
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
function inferRatioCompareRule(a, b, nthPart) {
  const result = ratioCompareRule(a, b, nthPart);
  return {
    name: ratioCompareRule.name,
    inputParameters: extractKinds(a, b, nthPart),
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
        ok: ![a.agent, a.entity].flat().includes(b.agentA) && ![a.agent, a.entity].includes(b.agentB) && b.agentA !== nthPart?.agent
      },
      {
        tex: `${formatNumber(a.quantity)} / (${formatRatio(abs(b.ratio))} + 1) * ${formatRatio(abs(b.ratio))}`,
        result: formatNumber(result.quantity),
        ok: b.agentA == nthPart?.agent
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
function inferConvertPartToPartToPartWholeRule(a, b, last) {
  const result = convertPartToPartToPartWholeRule(a, b, last.asPercent);
  const index = b.parts.indexOf(a.agent);
  return {
    name: convertPartToPartToPartWholeRule.name,
    inputParameters: extractKinds(a, b, last),
    question: `Vyj\xE1d\u0159i ${last.asPercent ? "procentem" : "pom\u011Brem"} ${result.part} z ${result.whole}?`,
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
function inferRatioCompareToCompareRule(a, b, last) {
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
function compRatiosToCompRule(a, b, nthPart) {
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
  const lastIndex = nthPart?.agent != null ? a.parts.findIndex((d) => d === nthPart.agent) : aIndex > bIndex ? aIndex : bIndex;
  const nthPartAgent = a.parts[lastIndex];
  return {
    kind: "cont",
    agent: [nthPartAgent],
    entity: b.entity,
    unit: b.unit,
    quantity: isNumber(b.quantity) && areNumbers(a.ratios) ? abs(b.quantity / (a.ratios[aIndex] - a.ratios[bIndex])) * a.ratios[lastIndex] : wrapToQuantity(`abs(b.quantity / (a.ratios[${aIndex}] - a.ratios[${bIndex}])) * a.ratios[${lastIndex}]`, { a, b })
  };
}
function inferCompRatiosToCompRule(a, b, nthPart) {
  const result = compRatiosToCompRule(a, b, nthPart);
  const aIndex = a.parts.indexOf(b.agentA);
  const bIndex = a.parts.indexOf(b.agentB);
  const lastIndex = nthPart?.agent != null ? a.parts.findIndex((d) => d === nthPart.agent) : aIndex > bIndex ? aIndex : bIndex;
  return {
    name: compRatiosToCompRule.name,
    inputParameters: extractKinds(a, b, nthPart),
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
function rateRule(a, rate) {
  const aEntity = a.kind == "cont" ? toEntity(a) : a.kind === "quota" ? a.entityQuota : a.entity;
  if (!(isSameEntity(aEntity, rate.entity) || isSameEntity(aEntity, rate.entityBase))) {
    throw `Mismatch entity ${formatEntity(aEntity)} any of ${formatEntity(rate.entity)}, ${formatEntity(rate.entityBase)}`;
  }
  const isEntityBase3 = isSameEntity(aEntity, rate.entity);
  const isUnitRate = rate.baseQuantity === 1;
  return {
    kind: "cont",
    agent: Array.isArray(a.agent) ? mergeAgents(a.agent, rate.agent) : normalizeToAgent(a.agent),
    entity: isEntityBase3 ? rate.entityBase.entity : rate.entity.entity,
    unit: isEntityBase3 ? rate.entityBase.unit : rate.entity.unit,
    quantity: isEntityBase3 ? isNumber(a.quantity) && isNumber(rate.quantity) && isNumber(rate.baseQuantity) ? a.quantity / (!isUnitRate ? rate.quantity / rate.baseQuantity : rate.quantity) : !isUnitRate ? wrapToQuantity(`a.quantity / (rate.quantity/rate.baseQuantity)`, { a, rate }) : wrapToQuantity(`a.quantity / rate.quantity`, { a, rate }) : isNumber(a.quantity) && isNumber(rate.quantity) && isNumber(rate.baseQuantity) ? a.quantity * (!isUnitRate ? rate.quantity / rate.baseQuantity : rate.quantity) : !isUnitRate ? wrapToQuantity(`a.quantity * (rate.quantity/rate.baseQuantity)`, { a, rate }) : wrapToQuantity(`a.quantity * rate.quantity`, { a, rate })
  };
}
function inferRateRule(a, rate) {
  const result = rateRule(a, rate);
  const aEntity = a.kind == "cont" ? a.entity : a.kind === "quota" ? a.agent : a.entity.entity;
  const isUnitRate = rate.baseQuantity === 1;
  return {
    name: rateRule.name,
    inputParameters: extractKinds(a, rate),
    question: containerQuestion(result),
    result,
    options: isNumber(a.quantity) && isNumber(rate.quantity) && isNumber(result.quantity) && isNumber(rate.baseQuantity) ? [
      { tex: `${formatNumber(a.quantity)} * ${formatNumber(rate.quantity)}`, result: formatNumber(result.quantity), ok: isUnitRate && aEntity !== rate.entity.entity },
      ...!isUnitRate ? [{ tex: `${formatNumber(a.quantity)} * (${formatNumber(rate.quantity)}/${formatNumber(rate.baseQuantity)})`, result: formatNumber(result.quantity), ok: !isUnitRate && aEntity !== rate.entity.entity }] : [],
      { tex: `${formatNumber(a.quantity)} / ${formatNumber(rate.quantity)}`, result: formatNumber(result.quantity), ok: isUnitRate && aEntity === rate.entity.entity },
      ...!isUnitRate ? [{ tex: `${formatNumber(a.quantity)} / (${formatNumber(rate.quantity)}/${formatNumber(rate.baseQuantity)})`, result: formatNumber(result.quantity), ok: !isUnitRate && aEntity === rate.entity.entity }] : []
    ] : []
  };
}
function toQuotaRule(a, quota, last) {
  const isQuota = isSameEntity(a, quota);
  const quantity = isNumber(a.quantity) && isNumber(quota.quantity) ? Math.floor(a.quantity / quota.quantity) : wrapToQuantity(`floor(a.quantity / quota.quantity)`, { a, quota });
  return {
    kind: "quota",
    agent: normalizeToAgent(a.agent),
    entity: isQuota ? last.entity ?? toEntity("skupin") : toEntity(quota.entity),
    entityQuota: toEntity(a),
    quantity: isQuota ? quantity : quota.quantity,
    baseQuantity: 1,
    restQuantity: isNumber(a.quantity) && isNumber(quota.quantity) ? a.quantity % quota.quantity : wrapToQuantity(`a.quantity % quota.quantity`, { a, quota }),
    moduloType: "floor",
    quotaQuantity: isQuota ? quota.quantity : quantity
  };
}
function inferToQuotaRule(a, quota, last) {
  const result = toQuotaRule(a, quota, last);
  const isQuota = isSameEntity(a, quota);
  if (isNumber(a.quantity) && isNumber(quota.quantity) && isNumber(result.quantity)) {
    return {
      name: toQuotaRule.name,
      inputParameters: extractKinds(a, quota),
      question: `Rozd\u011Bl ${formatNumber(a.quantity)} ${formatEntity({ entity: a.entity, unit: a.unit })} postupn\u011B na ${isQuota ? `skupiny velikosti ${formatNumber(quota.quantity)} ${formatEntity({ entity: quota.entity, unit: quota.unit })}` : `${formatNumber(quota.quantity)} ${formatEntity({ entity: quota.entity, unit: quota.unit })}`}`,
      result,
      options: [
        { tex: `${formatNumber(a.quantity)} / ${formatNumber(quota.quantity)}`, result: formatNumber(result.quantity), ok: true },
        { tex: `${formatNumber(quota.quantity)} / ${formatNumber(a.quantity)}`, result: formatNumber(result.quantity), ok: false }
      ]
    };
  } else {
    return resultAsQuestion(result, { name: toQuotaRule.name, inputParameters: extractKinds(a, quota) });
  }
}
function rateQuotaRule(a, rate, moduloType = "floor") {
  const aEntity = a.entity;
  if (!(aEntity === rate.entity.entity)) {
    throw `Mismatch entity ${aEntity} any of ${rate.entity.entity}, ${rate.entityBase.entity}`;
  }
  const isUnitRate = rate.baseQuantity === 1;
  let quantities;
  if (moduloType === "ceil") {
    quantities = {
      quantity: isNumber(a.quantity) && isNumber(rate.quantity) && isNumber(rate.baseQuantity) ? isUnitRate ? Math.ceil(a.quantity / rate.quantity) : Math.ceil(a.quantity / rate.quantity) * rate.baseQuantity : isUnitRate ? wrapToQuantity(`ceil(a.quantity / rate.quantity)`, { a, rate }) : wrapToQuantity(`ceil(a.quantity / rate.quantity) * rate.baseQuantity`, { a, rate }),
      restQuantity: isNumber(a.quantity) && isNumber(rate.quantity) ? a.quantity - rate.quantity * Math.ceil(a.quantity / rate.quantity) : wrapToQuantity(`a.quantity - rate.quantity * ceil(a.quantity / rate.quantity)`, { a, rate })
    };
  } else if (moduloType === "floor") {
    quantities = {
      quantity: isNumber(a.quantity) && isNumber(rate.quantity) && isNumber(rate.baseQuantity) ? isUnitRate ? Math.floor(a.quantity / rate.quantity) : Math.floor(a.quantity / rate.quantity) * rate.baseQuantity : isUnitRate ? wrapToQuantity(`floor(a.quantity / rate.quantity)`, { a, rate }) : wrapToQuantity(`floor(a.quantity / rate.quantity) * rate.baseQuantity`, { a, rate }),
      restQuantity: isNumber(a.quantity) && isNumber(rate.quantity) ? a.quantity - rate.quantity * Math.floor(a.quantity / rate.quantity) : wrapToQuantity(`a.quantity - rate.quantity * floor(a.quantity / rate.quantity)`, { a, rate })
    };
  } else {
    throw `Not supported moduloType:${moduloType}`;
  }
  return {
    kind: "quota",
    agent: normalizeToAgent(a.agent),
    entity: rate.entityBase,
    entityQuota: rate.entity,
    quotaQuantity: rate.quantity,
    quantity: quantities.quantity,
    baseQuantity: rate.baseQuantity,
    restQuantity: quantities.restQuantity,
    moduloType
  };
}
function inferRateQuotaRule(a, rate, last) {
  const result = rateQuotaRule(a, rate, last?.moduloType);
  const aEntity = a.entity;
  const isUnitRate = rate.baseQuantity === 1;
  return {
    name: rateRule.name,
    inputParameters: extractKinds(a, rate),
    question: isNumber(a.quantity) && isNumber(rate.quantity) && isNumber(result.quantity) ? `Rozd\u011Bl ${formatNumber(a.quantity)} ${formatEntity({ entity: a.entity, unit: a.unit })} postupn\u011B na skupiny velikosti ${formatNumber(rate.quantity)} ${formatEntity(rate.entity)}` : "",
    result,
    options: isNumber(a.quantity) && isNumber(rate.quantity) && isNumber(result.quantity) && isNumber(rate.baseQuantity) ? [
      { tex: `floor(${formatNumber(a.quantity)} * ${formatNumber(rate.quantity)})`, result: formatNumber(result.quantity), ok: isUnitRate && aEntity !== rate.entity.entity },
      ...!isUnitRate ? [{ tex: `floor(${formatNumber(a.quantity)} / ${formatNumber(rate.baseQuantity)}) * ${formatNumber(rate.quantity)}`, result: formatNumber(result.quantity), ok: !isUnitRate && aEntity !== rate.entity.entity }] : [],
      { tex: `ceil(${formatNumber(a.quantity)} / ${formatNumber(rate.quantity)})`, result: formatNumber(result.quantity), ok: isUnitRate && aEntity === rate.entity.entity },
      ...!isUnitRate ? [{ tex: `ceil(${formatNumber(a.quantity)} / ${formatNumber(rate.quantity)}) * ${formatNumber(rate.baseQuantity)}`, result: formatNumber(result.quantity), ok: !isUnitRate && aEntity === rate.entity.entity }] : []
    ] : []
  };
}
function inferRestQuantity(quota, rest) {
  const result = {
    kind: "cont",
    agent: normalizeToAgent(rest.agent ?? quota.agent),
    entity: quota.entityQuota.entity,
    unit: quota.entityQuota.unit,
    quantity: quota.restQuantity
  };
  return {
    name: "inferRestQuantity",
    inputParameters: extractKinds(quota, rest),
    question: containerQuestion(result),
    result,
    options: []
  };
}
function inferQuotaQuantity(quota, rest) {
  const result = {
    kind: "cont",
    agent: normalizeToAgent(rest.agent ?? quota.agent),
    entity: quota.entityQuota.entity,
    unit: quota.entityQuota.unit,
    quantity: quota.quotaQuantity
  };
  return {
    name: "inferQuotaQuantity",
    inputParameters: extractKinds(quota, rest),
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
function inferToPartWholeRatio(part, whole, last) {
  const result = toPartWholeRatio(part, whole, last.asPercent);
  return {
    name: toPartWholeRatio.name,
    inputParameters: extractKinds(part, whole, last),
    question: `Vyj\xE1d\u0159i ${last.asPercent ? "procentem" : "pom\u011Brem"} ${part.agent} z ${whole.agent}?`,
    result,
    options: isNumber(part.quantity) && isNumber(whole.quantity) && isNumber(result.ratio) ? [
      { tex: `${formatNumber(whole.quantity)} / ${formatNumber(part.quantity)} ${last.asPercent ? " * 100" : ""}`, result: last.asPercent ? formatNumber(result.ratio * 100) : formatRatio(result.ratio), ok: false },
      { tex: `${formatNumber(part.quantity)} / ${formatNumber(whole.quantity)} ${last.asPercent ? " * 100" : ""}`, result: last.asPercent ? formatNumber(result.ratio * 100) : formatRatio(result.ratio), ok: true }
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
    const ratios = items.map((d) => d.ratio);
    const ratio = areNumbers(ratios) ? ratios.reduce((out, d) => out += d, 0) : wrapToRatio(items.map((d, i) => `x${i + 1}.quantity`).join(" + "), Object.fromEntries(items.map((d, i) => [`x${i + 1}`, d])));
    return items.every((d) => d.kind === "ratio") ? { kind: "ratio", whole: bases[0], ratio, part: joinAgent(b.wholeAgent), asPercent: items[0].asPercent } : { kind: "comp-ratio", agentA: joinAgent(b.wholeAgent), agentB: bases[0], ratio, asPercent: items[0].asPercent };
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
function tupleRule(items, last) {
  const result = { kind: "tuple", agent: last.agent, items };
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
function toDeltaRule(a, b, last) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  return {
    kind: "delta",
    agent: { name: last.agent?.name ?? singleAgent(b.agent), nameBefore: singleAgent(a.agent), nameAfter: singleAgent(b.agent) },
    quantity: isNumber(a.quantity) && isNumber(b.quantity) ? b.quantity - a.quantity : wrapToQuantity(`b.quantity - a.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function inferToDeltaRule(a, b, last) {
  const result = toDeltaRule(a, b, last);
  return {
    name: toDeltaRule.name,
    inputParameters: extractKinds(a, b, last),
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
function pythagorasRule(a, b, last) {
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
  if (equalAgent(a.agent, last.longest) || equalAgent(b.agent, last.longest)) {
    const longest = equalAgent(a.agent, last.longest) ? a : b;
    const otherSite = equalAgent(a.agent, last.longest) ? b : a;
    return {
      ...temp,
      quantity: isNumber(longest.quantity) && isNumber(otherSite.quantity) ? Math.sqrt(Math.pow(longest.quantity, 2) - Math.pow(otherSite.quantity, 2)) : wrapToQuantity(`sqrt(longest.quantity^2 - otherSite.quantity^2)`, { longest, otherSite }),
      agent: equalAgent(last.sites[1], otherSite.agent) ? [last.sites[0]] : [last.sites[1]]
    };
  } else {
    return {
      ...temp,
      quantity: isNumber(a.quantity) && isNumber(b.quantity) ? Math.sqrt(Math.pow(a.quantity, 2) + Math.pow(b.quantity, 2)) : wrapToQuantity(`sqrt (a.quantity^2 + b.quantity^2)`, { a, b }),
      agent: [last.longest]
    };
  }
}
function inferPythagorasRule(a, b, last) {
  const result = pythagorasRule(a, b, last);
  const longest = equalAgent(a.agent, last.longest) ? a : b;
  const otherSite = equalAgent(a.agent, last.longest) ? b : a;
  return {
    name: pythagorasRule.name,
    inputParameters: extractKinds(a, b, last),
    question: `Vypo\u010D\xEDtej stranu ${result.agent} dle Pythagorovi v\u011Bty?`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(longest.quantity) && isNumber(otherSite.quantity) && isNumber(result.quantity) ? [
      { tex: `\\sqrt{${formatNumber(longest.quantity)}^2 - ${formatNumber(otherSite.quantity)}^2}`, result: formatNumber(result.quantity), ok: equalAgent(a.agent, last.longest) || equalAgent(b.agent, last.longest) },
      { tex: `\\sqrt{${formatNumber(a.quantity)}^2 + ${formatNumber(b.quantity)}^2}`, result: formatNumber(result.quantity), ok: !(equalAgent(a.agent, last.longest) || equalAgent(b.agent, last.longest)) }
    ] : []
  };
}
function alligationRule(items, last) {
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
    whole: last.agent,
    ...aEntity,
    ratios: [Math.abs(small - middle), Math.abs(large - middle)],
    parts: [singleAgent(nums[0].agent), singleAgent(nums[2].agent)]
  };
}
function inferAlligationRule(items, last) {
  const result = alligationRule(items, last);
  const [min2, avarage, max2] = items.map((d) => d.quantity).sort((f, s) => f - s);
  return {
    name: alligationRule.name,
    inputParameters: extractKinds(...items, last),
    question: `Vypo\u010D\xEDtej ${result.whole} mezi ${result.parts.join(" a ")} vyv\xE1\u017Een\xEDm v\u016F\u010Di pr\u016Fm\u011Bru?`,
    result,
    options: areNumbers(result.ratios) ? [] : []
  };
}
function triangleAngleRule(a, b, last) {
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
    agent: normalizeToAgent(last.agent)
  };
}
function inferTriangleAngleRule(a, b, last) {
  const result = triangleAngleRule(a, b, last);
  return {
    name: triangleAngleRule.name,
    inputParameters: extractKinds(a, b, last),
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
function toRatioCompareRule(a, b, ctor) {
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
    ...ctor.asPercent && { asPercent: true }
  };
}
function inferToRatioCompareRule(a, b, ctor) {
  const result = toRatioCompareRule(a, b, ctor);
  if (isNumber(result.ratio) && isNumber(a.quantity) && isNumber(b.quantity)) {
    const between = result.ratio > 1 / 2 && result.ratio < 2;
    return {
      name: toRatioCompareRule.name,
      inputParameters: extractKinds(a, b, ctor),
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
    return resultAsQuestion(result, { name: toRatioCompareRule.name, inputParameters: extractKinds(a, b, ctor) });
  }
}
function compareToRateRule(a, b, last) {
  return {
    kind: "rate",
    agent: last?.agent ?? [a.agentA],
    quantity: isNumber(a.quantity) && isNumber(b.quantity) ? abs(a.quantity) / abs(b.quantity) : wrapToQuantity(`abs(a.quantity) / abs(b.quantity)`, { a, b }),
    entity: { entity: a.entity, unit: a.unit },
    entityBase: { entity: b.entity, unit: b.unit },
    baseQuantity: 1
  };
}
function inferCompareToRateRule(a, b, last) {
  const result = compareToRateRule(a, b, last);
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
function toSlideRule(a, b, last) {
  if (a.entity !== b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  if (a.unit !== b.unit) {
    throw `Mismatch unit ${a.unit}, ${b.unit}`;
  }
  return {
    kind: "cont",
    agent: normalizeToAgent(last.agent ?? a.agent),
    quantity: last.kind === "slide-invert" ? isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity - b.quantity : wrapToQuantity(`a.quantity - b.quantity`, { a, b }) : isNumber(a.quantity) && isNumber(b.quantity) ? a.quantity + b.quantity : wrapToQuantity(`a.quantity + b.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function infetToSlideRule(a, b, last) {
  const result = toSlideRule(a, b, last);
  return {
    name: toSlideRule.name,
    inputParameters: extractKinds(a, b, last),
    question: `${containerQuestion(result)}`,
    result,
    options: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.quantity) ? [
      { tex: `${formatNumber(a.quantity)} ${last.kind === "slide-invert" ? "-" : "+"} ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: true },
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
function toRateRule(a, b, rate) {
  if (!equalAgent(a.agent, b.agent)) {
    throw `Mismatch angent ${a.agent}, ${b.agent}`;
  }
  const baseQuantity = rate?.baseQuantity ?? 1;
  const entity = a.kind === "rate" ? a.entity : toEntity(a);
  return {
    kind: "rate",
    agent: rate.agent ?? a.agent,
    quantity: isNumber(a.quantity) && isNumber(b.quantity) && isNumber(baseQuantity) ? baseQuantity === 1 ? a.quantity / b.quantity * baseQuantity : a.quantity / b.quantity * baseQuantity : isNumber(baseQuantity) && baseQuantity === 1 ? wrapToQuantity(`a.quantity / b.quantity`, { a, b }) : wrapToQuantity(`a.quantity / b.quantity * rate.baseQuantity`, { a, b, rate }),
    entity,
    entityBase: {
      entity: b.kind === "quota" ? b.entityQuota.entity : b.kind === "rate" ? b.entity.entity : b.entity,
      unit: b.kind === "quota" ? b.entityQuota.unit : b.kind === "rate" ? b.entity.unit : b.unit
    },
    baseQuantity: rate?.baseQuantity ?? 1
  };
}
function inferToRateRule(a, b, rate) {
  const result = toRateRule(a, b, rate);
  if (isNumber(a.quantity) && isNumber(b.quantity) && isNumber(result.baseQuantity) && isNumber(result.quantity)) {
    return {
      name: toRateRule.name,
      inputParameters: extractKinds(a, b, rate),
      question: `Rozd\u011Bl ${formatNumber(a.quantity)} ${formatEntity(a.kind === "rate" ? a.entity : toEntity(a))} rovnom\u011Brn\u011B ${formatNumber(b.quantity)} kr\xE1t${result.baseQuantity !== 1 ? ` po ${formatNumber(result.baseQuantity)} ${formatEntity(b.kind === "cont" ? toEntity(b) : b.kind === "rate" ? b.entity : b.entityQuota)}` : ""}`,
      result,
      options: [
        { tex: `${formatNumber(a.quantity)} / ${formatNumber(b.quantity)}`, result: formatNumber(result.quantity), ok: rate.baseQuantity === 1 },
        { tex: `${formatNumber(a.quantity)} / ${formatNumber(b.quantity)} * ${formatNumber(result.baseQuantity)}`, result: formatNumber(result.quantity), ok: rate.baseQuantity !== 1 },
        { tex: `${formatNumber(b.quantity)} / ${formatNumber(a.quantity)}`, result: formatNumber(b.quantity / a.quantity), ok: false }
      ]
    };
  } else {
    return resultAsQuestion(result, { name: toRateRule.name, inputParameters: extractKinds(a, b, rate) });
  }
}
function solveEquationRule(a, b, last) {
  return {
    kind: "cont",
    agent: [last.agent],
    quantity: last.kind === "quadratic-equation" ? helpers.solveQuadraticEquation(a.quantity, b.quantity, last.variable)[1] : helpers.solveLinearEquation(a.quantity, b.quantity, last.variable),
    ...last.entity
  };
}
function inferSolveEquationRule(a, b, last) {
  const result = solveEquationRule(a, b, last);
  return {
    name: solveEquationRule.name,
    inputParameters: extractKinds(a, b, last),
    question: `Vy\u0159e\u0161 rovnici ${a.agent} = ${b.agent} pro nezn\xE1mou ${last.variable}.`,
    result,
    options: []
  };
}
function toRatiosRule(parts, last) {
  const ratios = parts.map((d) => d.quantity);
  const agents = parts.map((d) => d.agent);
  return {
    kind: "ratios",
    parts: agents.map((d, i) => complementSingleAgent(d, agents)),
    ratios: last.useBase ? ratiosToBaseForm(ratios) : ratios,
    whole: last.whole
  };
}
function inferToRatiosRule(parts, last) {
  const result = toRatiosRule(parts, last);
  return {
    name: toRatiosRule.name,
    inputParameters: extractKinds(...parts, last),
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
function inferTrasitiveRateRule(a, b, last) {
  const result = transitiveRateRule(a, b, last.agent);
  return {
    name: transitiveRateRule.name,
    inputParameters: extractKinds(a, b),
    question: `Vypo\u010Dti ${last.agent} ${formatEntity(result.entity)} per ${formatEntity(result.entityBase)}?`,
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
function inferToScaleRule(target, factor, last) {
  const inverse = last.kind === "scale-invert";
  const quantity = isNumber(target.quantity) && isNumber(factor.quantity) ? inverse ? target.quantity * 1 / factor.quantity : target.quantity * factor.quantity : inverse ? wrapToQuantity("target.quantity * 1 / factor.quantity", { target, factor }) : wrapToQuantity("target.quantity * factor.quantity", { target, factor });
  const result = {
    ...target,
    agent: normalizeToAgent(last.agent ?? target.agent),
    quantity
  };
  const moreOrLess = (quantity2) => inverse ? quantity2 <= 1 : quantity2 > 1;
  return {
    name: "scaleRule",
    inputParameters: extractKinds(target, factor, last),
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
function nthPartFactorByRule(multi, factor, nthPart) {
  if (!areNumbers(multi.ratios) || !isNumber(factor)) {
    throw "ratios are not supported by non quantity types";
  }
  if (factor < 1) {
    throw `Ratios can be only extended by positive quantity ${factor}.`;
  }
  const partIndex = multi.parts.indexOf(nthPart.agent);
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
function inferNthPartFactorByRule(multi, factor, nthPart) {
  if (!areNumbers(multi.ratios) || !isNumber(factor.quantity)) {
    throw "ratios are not supported by non quantity types";
  }
  const result = nthPartFactorByRule(multi, factor.quantity, nthPart);
  return {
    name: nthPartFactorByRule.name,
    inputParameters: extractKinds(multi, factor, nthPart),
    question: `Roz\u0161\xED\u0159it pom\u011Br o ${nthPart.agent} ${formatNumber(factor.quantity)} kr\xE1t ${formatEntity(factor.kind === "rate" ? factor.entity : factor)}`,
    result,
    options: []
  };
}
function nthPartScaleByRule(multi, factor, nthPart) {
  if (!areNumbers(multi.ratios) || !isNumber(factor)) {
    throw "ratios are not supported by non quantity types";
  }
  if (factor < 1) {
    throw `Ratios can be only extended by positive quantity ${factor}.`;
  }
  const partIndex = multi.parts.indexOf(nthPart.agent);
  const multiplePartByFactor = (arr) => arr.map((d, i) => i === partIndex ? d * factor : d);
  return {
    kind: "ratios",
    whole: multi.whole,
    parts: multi.parts,
    ratios: multiplePartByFactor(multi.ratios)
  };
}
function inferNthPartScaleByRule(multi, factor, nthPart) {
  if (!areNumbers(multi.ratios) || !isNumber(factor.quantity)) {
    throw "ratios are not supported by non quantity types";
  }
  const result = nthPartScaleByRule(multi, factor.quantity, nthPart);
  return {
    name: nthPartScaleByRule.name,
    inputParameters: extractKinds(multi, factor, nthPart),
    question: `Roz\u0161\xED\u0159it pom\u011Br o ${nthPart.agent} ${formatNumber(factor.quantity)} kr\xE1t ${formatEntity(factor.kind === "rate" ? factor.entity : factor)}`,
    result,
    options: []
  };
}
function matchAgent(d, a) {
  return Array.isArray(a.agent) ? a.agent.includes(d) : d == a.agent;
}
function partEqualRule(compare, total, nthPart) {
  const isFirst = nthPart != null && equalAgent(compare.agentA, nthPart);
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
function inferPartEqualRule(diff, b, nthPart) {
  const result = partEqualRule(diff, b, nthPart);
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
function inferenceRuleEx(...args) {
  const [a, b, ...rest] = args;
  const last = rest?.length > 0 ? rest[rest.length - 1] : null;
  const kind = last?.kind;
  if (last == null && a.kind == "eval-expr") {
    return inferEvalToQuantityRule([], a);
  }
  if (["sum-combine", "sum", "product-combine", "product", "gcd", "lcd", "sequence", "tuple", "eval-expr", "eval-formula", "alligation"].includes(last?.kind)) {
    const arr = [a, b].concat(rest.slice(0, -1));
    if (last.kind === "sequence") return inferToSequenceRule(arr);
    if (last.kind === "gcd") return inferGcdRule(arr, last);
    if (last.kind === "lcd") return inferLcdRule(arr, last);
    if (last.kind === "eval-expr" || last.kind === "eval-formula") return inferEvalToQuantityRule(arr, last);
    if (last.kind === "tuple") return tupleRule(arr, last);
    if (["product-combine", "product"].includes(last.kind)) return inferProductRule(arr, last);
    if (["sum-combine", "sum"].includes(last.kind)) return inferSumRule(arr, last);
    if (last.kind === "alligation") return inferAlligationRule(arr, last);
    return null;
  } else if (last?.kind === "ratios" && args.length > 3) {
    const arr = [a, b].concat(rest.slice(0, -1));
    if (arr.every((d) => d.kind === "comp-ratio")) return inferConvertRatioCompareToRatiosRule(arr, last);
    if (arr.every((d) => d.kind === "cont")) return inferToRatiosRule(arr, last);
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
    if (kind === "comp-diff") return inferToCompareDiffRule(a, b, last);
    if (kind === "scale" || kind === "scale-invert") return inferToScaleRule(a, b, last);
    if (kind === "slide" || kind === "slide-invert") return infetToSlideRule(a, b, last);
    if (kind === "diff") return inferToDifferenceRule(a, b, last);
    if (kind === "quota") return inferToQuotaRule(a, b, last);
    if (kind === "delta") return inferToDeltaRule(a, b, last);
    if (kind === "pythagoras") return inferPythagorasRule(a, b, last);
    if (kind === "triangle-angle") return inferTriangleAngleRule(a, b, last);
    if (kind === "rate") return inferToRateRule(a, b, last);
    if (kind === "ratios") return inferToRatiosRule([a, b], last);
    if (kind === "comp-ratio") return inferToRatioCompareRule(a, b, last);
    if (kind === "ratio") return inferToPartWholeRatio(a, b, last);
    if (kind === "linear-equation") return inferSolveEquationRule(a, b, last);
    if (kind === "quadratic-equation") return inferSolveEquationRule(a, b, last);
    return inferToCompareRule(a, b);
  } else if (a.kind === "delta" && b.kind == "delta") {
    return inferToCompareRule(a, b);
  } else if (a.kind === "comp-ratio" && b.kind === "comp-ratio" && kind === "ratios") {
    return inferConvertRatioCompareToRatiosRule([a, b], last);
  } else if ((a.kind === "comp-ratio" || a.kind === "cont") && b.kind === "simplify-expr") {
    return inferSimplifyExprRule(a, b);
  } else if (a.kind === "simplify-expr" && (b.kind === "comp-ratio" || b.kind === "cont")) {
    return inferSimplifyExprRule(b, a);
  } else if ((a.kind === "cont" || a.kind === "rate" || a.kind === "quota") && (b.kind === "eval-expr" || b.kind === "eval-formula")) {
    return inferEvalToQuantityRule([a], b);
  } else if ((a.kind === "eval-expr" || a.kind === "eval-formula") && (b.kind === "cont" || b.kind === "rate" || b.kind === "quota")) {
    return inferEvalToQuantityRule([b], a);
  } else if (a.kind === "rate" && b.kind === "rate") {
    if (last?.kind === "ratios") {
      return inferToRatiosRule([a, b], last);
    }
    if (last?.kind === "linear-equation") {
      return inferSolveEquationRule(a, b, last);
    }
    if (last?.kind === "rate") {
      return inferTrasitiveRateRule(a, b, last);
    }
    if (last?.kind === "comp-ratio") {
      return inferToRatioCompareRule(a, b, last);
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
    return kind === "diff" ? inferToDifferenceAsRatioRule(a, b, last) : kind === "comp-ratio" ? inferToPartWholeCompareRule(a, b) : inferTransitiveRatioRule(a, b);
  } else if (a.kind === "comp" && (b.kind === "cont" || b.kind === "rate")) {
    return kind === "comp-part-eq" && b.kind === "cont" ? inferPartEqualRule(a, b, last.nthPart) : inferCompareRule(b, a);
  } else if ((a.kind === "cont" || a.kind == "rate") && b.kind === "comp") {
    return kind === "comp-part-eq" && a.kind === "cont" ? inferPartEqualRule(b, a, last.nthPart) : inferCompareRule(a, b);
  } else if ((a.kind === "cont" || a.kind == "rate") && (b.kind === "cont" || b.kind == "quota" || b.kind === "rate") && kind == "rate") {
    return inferToRateRule(a, b, last);
  } else if ((b.kind === "cont" || b.kind == "rate") && (a.kind === "cont" || a.kind == "quota" || a.kind === "rate") && kind == "rate") {
    return inferToRateRule(b, a, last);
  } else if ((a.kind === "cont" || a.kind === "quota" || a.kind === "rate") && b.kind == "rate") {
    return kind === "ratio" ? inferToPartWholeRatio(b, a, last) : kind === "quota" && a.kind === "cont" ? inferRateQuotaRule(a, b, last) : inferRateRule(a, b);
  } else if (a.kind === "rate" && (b.kind == "cont" || b.kind === "quota" || b.kind === "rate")) {
    return kind === "ratio" ? inferToPartWholeRatio(a, b, last) : kind === "quota" && b.kind === "cont" ? inferRateQuotaRule(b, a, last) : inferRateRule(b, a);
  } else if (a.kind === "comp" && b.kind == "comp-ratio") {
    return kind === "comp" ? inferTransitiveCompareRule(a, b) : inferRatioCompareToCompareRule(b, a, kind === "nth-part" && last);
  } else if (a.kind === "comp-ratio" && b.kind == "comp") {
    return kind === "comp" ? inferTransitiveCompareRule(b, a) : inferRatioCompareToCompareRule(a, b, kind === "nth-part" && last);
  } else if (a.kind === "comp" && b.kind == "ratios") {
    return inferCompRatiosToCompRule(b, a, kind === "nth-part" && last);
  } else if (a.kind === "ratios" && b.kind == "comp") {
    return inferCompRatiosToCompRule(a, b, kind === "nth-part" && last);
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
    return inferRatioCompareRule(b, a, kind === "nth-part" && last);
  } else if ((a.kind === "cont" || a.kind === "rate") && b.kind === "comp-ratio") {
    return inferRatioCompareRule(a, b, kind === "nth-part" && last);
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
    return a.ratio == null ? inferConvertTwoPartRatioToRatioCompareRule(b, a) : inferConvertRatioCompareToTwoPartRatioRule(a, b, kind === "ratios-base" && last);
  } else if (a.kind === "ratios" && b.kind === "comp-ratio") {
    return b.ratio == null ? inferConvertTwoPartRatioToRatioCompareRule(a, b) : inferConvertRatioCompareToTwoPartRatioRule(b, a, kind === "ratios-base" && last);
  } else if (a.kind === "comp-ratio" && b.kind === "invert-comp-ratio") {
    return inferInvertRatioCompareRule(a);
  } else if (a.kind === "invert-comp-ratio" && b.kind === "comp-ratio") {
    return inferInvertRatioCompareRule(b);
  } else if (a.kind === "comp-ratio" && b.kind === "comp-ratio") {
    return kind === "diff" ? inferToDifferenceAsRatioRule(a, b, last) : inferTransitiveRatioCompareRule(a, b);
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
    return kind === "ratio" ? inferConvertPartToPartToPartWholeRule(a, b, last) : null;
  } else if (a.kind === "ratios" && b.kind === "nth-part") {
    return kind === "ratio" ? inferConvertPartToPartToPartWholeRule(b, a, last) : null;
  } else if (a.kind === "rate" && b.kind == "ratios") {
    if (kind === "nth-factor") {
      return inferNthPartFactorByRule(b, a, last);
    } else if (kind === "nth-scale") {
      return inferNthPartScaleByRule(b, a, last);
    } else {
      return inferPartToPartRule(a, b, kind === "nth-part" && last);
    }
  } else if (a.kind === "ratios" && b.kind == "rate") {
    if (kind === "nth-factor") {
      return inferNthPartFactorByRule(a, b, last);
    } else if (kind === "nth-scale") {
      return inferNthPartScaleByRule(a, b, last);
    } else {
      return inferPartToPartRule(b, a, kind === "nth-part" && last);
    }
  } else if (a.kind === "cont" && b.kind == "balanced-partition") {
    return inferBalancedPartitionRule(a, b, kind === "nth-part" && last);
  } else if (a.kind === "balanced-partition" && b.kind == "cont") {
    return inferBalancedPartitionRule(b, a, kind === "nth-part" && last);
  } else if (a.kind === "cont" && b.kind == "ratios") {
    return kind === "scale" ? inferMapRatiosByFactorRule(b, a) : kind === "scale-invert" ? inferMapRatiosByFactorRule(b, a, true) : kind === "nth-factor" ? inferNthPartFactorByRule(b, a, last) : kind === "nth-part" ? inferPartToPartRule(a, b, last) : inferPartToPartRule(a, b);
  } else if (a.kind === "ratios" && b.kind == "cont") {
    return kind === "scale" ? inferMapRatiosByFactorRule(a, b) : kind === "scale-invert" ? inferMapRatiosByFactorRule(a, b, true) : kind === "nth-factor" ? inferNthPartFactorByRule(a, b, last) : kind === "nth-part" ? inferPartToPartRule(b, a, last) : inferPartToPartRule(b, a);
  } else if (a.kind === "ratios" && b.kind === "quota") {
    return inferPartToPartRule(b, a);
  } else if (a.kind === "quota" && b.kind === "ratios") {
    return inferPartToPartRule(a, b);
  } else if (a.kind === "cont" && b.kind === "comp-diff") {
    return inferCompareDiffRule(a, b);
  } else if (a.kind === "comp-diff" && b.kind === "cont") {
    return inferCompareDiffRule(b, a);
  } else if (a.kind === "sequence" && b.kind === "cont") {
    return kind === "nth" ? inferNthPositionRule(b, a, last.entity) : inferNthTermRule(b, a);
  } else if (a.kind === "cont" && b.kind === "sequence") {
    return kind === "nth" ? inferNthPositionRule(a, b, last.entity) : inferNthTermRule(a, b);
  } else if (a.kind === "pattern" && b.kind === "cont") {
    return kind === "nth" ? inferNthPositionRule(b, a, last.entity) : inferNthTermRule(b, a);
  } else if (a.kind === "cont" && b.kind === "pattern") {
    return kind === "nth" ? inferNthPositionRule(a, b, last.entity) : inferNthTermRule(a, b);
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
    return inferCompareToRateRule(b, a, kind === "rate" && last);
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
function gcdFromPrimeFactors(primeFactors) {
  const intersection3 = (arr1, arr2) => {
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
  return primeFactors.reduce((acc, curr) => intersection3(acc, curr), primeFactors[0] || []);
}
function lcdFromPrimeFactors(primeFactors) {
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
  return primeFactors.reduce((acc, curr) => union(acc, curr), []);
}
function ratiosToBaseForm(ratios) {
  let precision = 1e6;
  let nums = ratios.map((r) => Math.round(r * precision));
  function gcd2(a, b) {
    return b === 0 ? a : gcd2(b, a % b);
  }
  let overallGCD = nums.reduce((a, b) => gcd2(a, b));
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
  const intersection3 = [];
  const onlyInArr1 = [];
  const onlyInArr2 = [];
  for (const item of set1) {
    if (set2.has(item)) {
      intersection3.push(item);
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
function areNumbers(ratios) {
  return ratios.every((d) => isNumber(d));
}
function areTupleNumbers(ratios) {
  return ratios.every((d) => d.every((d2) => isNumber(d2)));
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

// src/utils/deduce-utils.js
var defaultHelpers2 = {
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
var helpers2 = defaultHelpers2;
function configure(config) {
  helpers2 = { ...defaultHelpers2, ...config };
}
var EmptyUnit2 = "";
function dimensionEntity2(unit = "cm") {
  return {
    length: { entity: "d\xE9lka", unit },
    area: { entity: "obsah", unit: unit === EmptyUnit2 ? EmptyUnit2 : `${unit}2` },
    volume: { entity: "objem", unit: unit === EmptyUnit2 ? EmptyUnit2 : `${unit}3` },
    lengths: ["d\xE9lka", unit],
    areas: ["obsah", unit === EmptyUnit2 ? EmptyUnit2 : `${unit}2`],
    volumes: ["objem", unit === EmptyUnit2 ? EmptyUnit2 : `${unit}3`]
  };
}
var dim2 = dimensionEntity2();
function isQuantityPredicate2(value) {
  return ["cont", "comp", "transfer", "rate", "comp-diff", "transfer", "rate-quota", "quota", "delta"].includes(value.kind);
}
function isRatioPredicate2(value) {
  return ["ratio", "comp-ratio"].includes(value.kind);
}
function isRatePredicate2(value) {
  return value.kind === "rate";
}
function isQuotaPredicate2(value) {
  return value.kind === "quota";
}
function convertToExpression2(expectedValue, compareTo, expectedValueOptions, variable = "x") {
  const convertedValue = Array.isArray(expectedValue) ? expectedValue : expectedValueOptions.asFraction ? helpers2.convertToFraction(expectedValue) : expectedValueOptions.asPercent ? expectedValue / 100 : expectedValue;
  const toCompare = (comp) => `${variable} ${comp} ${convertedValue}`;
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
function compareRule2(a, b) {
  const aEntity = toEntity2(a.entity);
  const bEntity = toEntity2(b.entity);
  if (!isSameEntity2(aEntity, bEntity)) {
    throw `Mismatch entity ${aEntity.entity} ${aEntity.unit ?? ""}, ${bEntity.entity} ${bEntity.unit ?? ""}`;
  }
  if (equalAgent2(a.agent, b.agentB)) {
    return {
      ...a,
      agent: [b.agentA],
      quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity + b.quantity : wrapToQuantity2(`a.quantity + b.quantity`, { a, b })
    };
  } else if (equalAgent2(a.agent, b.agentA)) {
    return {
      ...a,
      agent: [b.agentB],
      quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity + -1 * b.quantity : wrapToQuantity2(`a.quantity + -1 * b.quantity`, { a, b })
    };
  }
  throw `No matching agents ${a.agent, b.agentA, b.agentB}`;
}
function inferCompareRule2(a, b) {
  const result = compareRule2(a, b);
  return {
    name: compareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `${computeQuestion2(result.quantity)} ${equalAgent2(a.agent, b.agentB) ? b.agentA : b.agentB}${formatEntity2(toEntity2(result.entity))}?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} ${b.quantity > 0 ? " + " : " - "} ${formatNumber2(abs2(b.quantity))} `, result: formatNumber2(result.quantity), ok: equalAgent2(a.agent, b.agentB) },
      { tex: `${formatNumber2(a.quantity)} ${b.quantity > 0 ? " - " : " + "} ${formatNumber2(abs2(b.quantity))} `, result: formatNumber2(result.quantity), ok: equalAgent2(a.agent, b.agentA) }
    ] : []
  };
}
function angleCompareRule2(a, b) {
  return {
    kind: "cont",
    agent: equalAgent2(a.agent, b.agentB) ? [b.agentA] : [b.agentB],
    quantity: computeOtherAngle2(a, b.relationship),
    entity: toEntity2(a.entity).entity,
    unit: a.kind === "cont" ? a.unit : a.entity.unit
  };
}
function inferAngleCompareRule2(a, b) {
  const result = angleCompareRule2(a, b);
  return {
    name: angleCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Vypo\u010Dti ${equalAgent2(a.agent, b.agentB) ? [b.agentA] : [b.agentB]}? ${b.agentA} je ${formatAngle2(b.relationship)} k ${b.agentB}.`,
    result,
    options: isNumber2(result.quantity) ? [
      { tex: `90 - ${a.quantity} `, result: formatNumber2(result.quantity), ok: b.relationship == "complementary" },
      { tex: `180 - ${a.quantity} `, result: formatNumber2(result.quantity), ok: b.relationship == "supplementary" || b.relationship == "sameSide" },
      { tex: `180 - 2 * ${a.quantity} `, result: formatNumber2(result.quantity), ok: b.relationship == "isosceles-triangle-at-the-apex" },
      { tex: `(180 - ${a.quantity})/2`, result: formatNumber2(result.quantity), ok: b.relationship == "isosceles-triangle-at-the-base" },
      { tex: `${a.quantity}`, result: formatNumber2(result.quantity), ok: b.relationship != "supplementary" && b.relationship != "complementary" && b.relationship != "sameSide" }
    ] : []
  };
}
function toPartWholeCompareRule2(a, b) {
  if (a.whole != b.whole) {
    throw `Mismatch entity ${a.whole}, ${b.whole} `;
  }
  return {
    kind: "comp-ratio",
    agentB: b.part,
    agentA: a.part,
    ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? a.ratio / b.ratio : wrapToRatio2(`a.ratio / b.ratio`, { a, b })
  };
}
function inferToPartWholeCompareRule2(a, b) {
  const result = toPartWholeCompareRule2(a, b);
  return {
    name: toPartWholeCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}. Kolikr\xE1t?`,
    result,
    options: isNumber2(a.ratio) && isNumber2(b.ratio) ? [
      {
        tex: `${formatRatio2(a.ratio)} / ${formatRatio2(b.ratio)}`,
        result: formatRatio2(a.ratio / b.ratio),
        ok: true
      },
      { tex: `${formatRatio2(b.ratio)} / ${formatRatio2(a.ratio)}`, result: formatRatio2(b.ratio / a.ratio), ok: false }
    ] : []
  };
}
function partWholeCompareRule2(b, a) {
  if (!(a.part == b.agentA || a.part == b.agentB)) {
    throw `Mismatch agent ${a.part} any of ${b.agentA}, ${b.agentB}`;
  }
  if (a.part == b.agentB) {
    return {
      kind: "ratio",
      whole: a.whole,
      part: b.agentA,
      ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? b.ratio >= 0 ? a.ratio * b.ratio : a.ratio / abs2(b.ratio) : wrapToRatio2(`a.ratio * b.ratio`, { a, b })
    };
  } else if (a.part == b.agentA) {
    return {
      kind: "ratio",
      whole: a.whole,
      part: b.agentB,
      ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? b.ratio > 0 ? a.ratio / b.ratio : a.ratio * abs2(b.ratio) : wrapToRatio2(`a.ratio / b.ratio`, { a, b })
    };
  }
}
function inferPartWholeCompareRule2(b, a) {
  const result = partWholeCompareRule2(b, a);
  return {
    name: partWholeCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `${computeQuestion2(result.ratio)} ${a.part == b.agentB ? b.agentA : b.agentB}?`,
    result,
    options: isNumber2(a.ratio) && isNumber2(b.ratio) ? [
      { tex: `${formatRatio2(a.ratio)} * ${formatRatio2(abs2(b.ratio))}`, result: formatRatio2(a.ratio * b.ratio), ok: a.part == b.agentB && b.ratio >= 0 || a.part == b.agentA && b.ratio < 0 },
      { tex: `${formatRatio2(a.ratio)} / ${formatRatio2(abs2(b.ratio))}`, result: formatRatio2(a.ratio / b.ratio), ok: a.part == b.agentA && b.ratio >= 0 || a.part == b.agentB && b.ratio < 0 }
    ] : []
  };
}
function transitiveRatioCompareRule2(a, b) {
  if (a.agentB === b.agentA) {
    return {
      kind: "comp-ratio",
      agentA: a.agentA,
      agentB: b.agentB,
      ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? abs2(a.ratio) * abs2(b.ratio) : wrapToRatio2(`abs(a.ratio) * abs(b.ratio)`, { a, b }),
      asPercent: a.asPercent && b.asPercent
    };
  } else if (a.agentB === b.agentB) {
    return {
      kind: "comp-ratio",
      agentA: a.agentA,
      agentB: b.agentA,
      ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? abs2(a.ratio) * 1 / abs2(b.ratio) : wrapToRatio2(`abs(a.ratio) * 1 / abs(b.ratio)`, { a, b }),
      asPercent: a.asPercent && b.asPercent
    };
  } else if (a.agentA === b.agentA) {
    return {
      kind: "comp-ratio",
      agentA: a.agentB,
      agentB: b.agentB,
      ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? 1 / abs2(a.ratio) * abs2(b.ratio) : wrapToRatio2(`1 / abs(a.ratio) * abs(b.ratio)`, { a, b }),
      asPercent: a.asPercent && b.asPercent
    };
  } else if (a.agentA === b.agentB) {
    return {
      kind: "comp-ratio",
      agentA: a.agentB,
      agentB: b.agentA,
      ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? 1 / abs2(a.ratio) * 1 / abs2(b.ratio) : wrapToRatio2(`1 / abs(a.ratio) * 1 / abs(b.ratio)`, { a, b }),
      asPercent: a.asPercent && b.asPercent
    };
  } else {
    throw `Mismatch agent ${a.agentA}, ${a.agentB} any of ${b.agentA}, ${b.agentB}`;
  }
}
function transitiveRatiosCompareRule2(a, b) {
  if (a.ratios.length != 2 || b.ratios.length != 2) {
    throw "Only two part ratios is supported.";
  }
  if (!areNumbers2(a.ratios) || !areNumbers2(b.ratios)) {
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
      ratios: [lcdCalc2(shared) / shared[0] * factorA, lcdCalc2(shared) / shared[1] * factorB]
    };
  } else if (aAgentB === bAgentB) {
    const shared = [aRatios[1], bRatios[1]];
    const factorA = aRatios[0];
    const factorB = bRatios[0];
    return {
      kind: "ratios",
      whole: a.whole,
      parts: [aAgentA, bAgentA],
      ratios: [lcdCalc2(shared) / shared[0] * factorA, lcdCalc2(shared) / shared[1] * factorB]
    };
  } else if (aAgentA === bAgentA) {
    const shared = [aRatios[0], bRatios[0]];
    const factorA = aRatios[1];
    const factorB = bRatios[1];
    return {
      kind: "ratios",
      whole: a.whole,
      parts: [aAgentB, bAgentB],
      ratios: [lcdCalc2(shared) / shared[0] * factorA, lcdCalc2(shared) / shared[1] * factorB]
    };
  } else if (aAgentA === bAgentB) {
    const shared = [aRatios[0], bRatios[1]];
    const factorA = aRatios[1];
    const factorB = bRatios[0];
    return {
      kind: "ratios",
      whole: a.whole,
      parts: [aAgentB, bAgentA],
      ratios: [lcdCalc2(shared) / shared[0] * factorA, lcdCalc2(shared) / shared[1] * factorB]
    };
  } else {
    throw `Mismatch agent ${aAgentA}, ${aAgentB} any of ${bAgentA}, ${bAgentB}`;
  }
}
function inferTransitiveRatioCompareRule2(a, b) {
  const result = transitiveRatioCompareRule2(a, b);
  return {
    name: transitiveRatioCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}?`,
    result,
    options: isNumber2(a.ratio) && isNumber2(b.ratio) && isNumber2(result.ratio) ? [
      { tex: `${formatRatio2(abs2(a.ratio))} * ${formatRatio2(abs2(b.ratio))}`, result: formatRatio2(result.ratio), ok: a.agentB === b.agentA },
      { tex: `${formatRatio2(abs2(a.ratio))} / ${formatRatio2(abs2(b.ratio))}`, result: formatRatio2(result.ratio), ok: a.agentB === b.agentB },
      { tex: `1/${formatRatio2(abs2(a.ratio))} * ${formatRatio2(abs2(b.ratio))}`, result: formatRatio2(result.ratio), ok: a.agentA === b.agentA },
      { tex: `1/${formatRatio2(abs2(a.ratio))} / ${formatRatio2(abs2(b.ratio))}`, result: formatRatio2(result.ratio), ok: a.agentA === b.agentB }
    ] : []
  };
}
function inferTransitiveRatiosCompareRule2(a, b) {
  const result = transitiveRatiosCompareRule2(a, b);
  return {
    name: transitiveRatiosCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Porovnej ${result.parts[0]} a ${result.parts[0]}?`,
    result,
    options: areNumbers2(a.ratios) && areNumbers2(b.ratios) && areNumbers2(result.ratios) ? [
      // { tex: `${formatRatio(abs(a.ratio))} * ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentB === b.agentA },
      // { tex: `${formatRatio(abs(a.ratio))} / ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentB === b.agentB },
      // { tex: `1/${formatRatio(abs(a.ratio))} * ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentA === b.agentA },
      // { tex: `1/${formatRatio(abs(a.ratio))} / ${formatRatio(abs(b.ratio))}`, result: formatRatio(result.ratio), ok: a.agentA === b.agentB }
    ] : []
  };
}
function convertRatioCompareToRatioRule2(b) {
  if (!isNumber2(b.ratio)) {
    throw "convertRatioCompareToRatioRule does not non quantity";
  }
  const whole = b.ratio > 1 ? b.agentA : b.agentB;
  return { kind: "ratio", whole, part: whole == b.agentB ? b.agentA : b.agentB, ratio: whole == b.agentA ? abs2(b.ratio) : abs2(1 / b.ratio) };
}
function inferConvertRatioCompareToRatioRule2(b) {
  const result = convertRatioCompareToRatioRule2(b);
  return {
    name: convertRatioCompareToRatioRule2.name,
    inputParameters: extractKinds2(b),
    question: `Vyj\xE1d\u0159i ${result.part} jako \u010D\xE1st z ${result.whole}?`,
    result,
    options: isNumber2(result.ratio) && isNumber2(b.ratio) ? [
      { tex: `${formatRatio2(abs2(b.ratio))}`, result: formatRatio2(result.ratio), ok: result.whole == b.agentA },
      { tex: `1 / ${formatRatio2(abs2(b.ratio))}`, result: formatRatio2(result.ratio), ok: result.whole == b.agentB }
    ] : []
  };
}
function convertRatioCompareToTwoPartRatioRule2(b, a) {
  if (!isNumber2(b.ratio)) {
    throw "convertToPartToPartRatios does not non quantity";
  }
  return { kind: "ratios", whole: a.whole, parts: [b.agentA, b.agentB], ratios: [abs2(b.ratio), 1] };
}
function inferConvertRatioCompareToTwoPartRatioRule2(b, a, last2) {
  const tempResult = convertRatioCompareToTwoPartRatioRule2(b, a);
  if (!isNumber2(b.ratio) || !areNumbers2(tempResult.ratios)) {
    throw "convertToPartToPartRatios does not support expressions";
  }
  const result = {
    ...tempResult,
    ratios: last2 != null ? ratiosToBaseForm2(tempResult.ratios) : tempResult.ratios
  };
  return {
    name: convertRatioCompareToTwoPartRatioRule2.name,
    inputParameters: extractKinds2(b),
    question: `Vyj\xE1d\u0159i pom\u011Brem \u010D\xE1st\xED ${[b.agentA, b.agentB].join(":")}?`,
    result,
    options: areNumbers2(result.ratios) ? [
      { tex: `${formatRatio2(abs2(b.ratio))}`, result: result.ratios.map((d) => formatRatio2(d)).join(":"), ok: true },
      { tex: `1 / ${formatRatio2(abs2(b.ratio))}`, result: result.ratios.map((d) => formatRatio2(d)).join(":"), ok: false }
    ] : []
  };
}
function convertRatioCompareToRatiosRule2(arr, a) {
  const numbers = arr.map((d) => d.ratio);
  if (!areNumbers2(numbers)) {
    throw "convertRatioCompareToRatiosRule does not non quantity";
  }
  return { kind: "ratios", whole: a.whole, parts: arr.map((d) => d.agentA).concat(arr[0].agentB), ratios: numbers.map((d) => abs2(d)).concat(1) };
}
function inferConvertRatioCompareToRatiosRule2(arr, a, last2) {
  const numbers = arr.map((d) => d.ratio);
  const tempResult = convertRatioCompareToRatiosRule2(arr, a);
  if (!areNumbers2(numbers) || !areNumbers2(tempResult.ratios)) {
    throw "convertRatioCompareToRatiosRule does not support expressions";
  }
  const result = {
    ...tempResult,
    ratios: last2 != null ? ratiosToBaseForm2(tempResult.ratios) : tempResult.ratios
  };
  return {
    name: convertRatioCompareToRatiosRule2.name,
    inputParameters: [],
    question: `Vyj\xE1d\u0159i pom\u011Brem \u010D\xE1st\xED ${tempResult.parts.join(":")}?`,
    result,
    options: areNumbers2(result.ratios) ? [
      { tex: `${numbers.map((d) => formatRatio2(abs2(d)))}`, result: result.ratios.map((d) => formatRatio2(d)).join(":"), ok: true },
      { tex: `1 / ${numbers.map((d) => formatRatio2(abs2(d)))}`, result: result.ratios.map((d) => formatRatio2(d)).join(":"), ok: false }
    ] : []
  };
}
function unitConvertFactors2(aUnit, b) {
  const destination = helpers2.unitAnchor(aUnit);
  const origin = helpers2.unitAnchor(b.unit);
  const convertFactor = destination >= origin ? destination / origin : origin / destination;
  return { destination, origin, convertFactor };
}
function convertToUnitRule2(a, b) {
  if (a.unit == null) {
    throw `Missing unit ${a.kind === "cont" ? a.agent : `${a.agentA} to ${a.agentB}`} a ${a.entity}`;
  }
  const { destination, origin, convertFactor } = unitConvertFactors2(a.unit, b);
  return {
    ...a,
    quantity: isNumber2(a.quantity) ? helpers2.convertToUnit(a.quantity, a.unit, b.unit) : destination >= origin ? wrapToQuantity2(`a.quantity * ${convertFactor}`, { a }) : wrapToQuantity2(`a.quantity / ${convertFactor}`, { a }),
    unit: b.unit
  };
}
function inferConvertToUnitRule2(a, b) {
  const result = convertToUnitRule2(a, b);
  const { destination, origin, convertFactor } = unitConvertFactors2(a.unit, b);
  return {
    name: convertToUnitRule2.name,
    inputParameters: extractKinds2(a, b),
    question: isNumber2(a.quantity) ? `P\u0159eve\u010F ${formatNumber2(a.quantity)} ${formatEntity2(a)} na ${b.unit}.` : `P\u0159eve\u010F na ${b.unit}.`,
    result,
    options: isNumber2(a.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} * ${formatNumber2(convertFactor)}`, result: formatNumber2(result.quantity), ok: destination >= origin },
      { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(convertFactor)}`, result: formatNumber2(result.quantity), ok: destination < origin }
    ] : []
  };
}
function convertToUnitAsRate2(a, b) {
  const isBaseEntity = b.entity === a.entityBase.entity;
  const entityToConvert = isBaseEntity ? a.entityBase : a.entity;
  if (entityToConvert.unit == null) {
    throw `Missing unit ${a.agent} a ${entityToConvert.entity}`;
  }
  const { destination, origin, convertFactor } = unitConvertFactors2(entityToConvert.unit, b);
  const unit = b.unit;
  const entity = isBaseEntity ? a.entity : { ...a.entity, unit };
  const entityBase = isBaseEntity ? { ...a.entityBase, unit } : a.entityBase;
  const quantity = isBaseEntity ? isNumber2(a.baseQuantity) ? helpers2.convertToUnit(a.baseQuantity, entityToConvert.unit, b.unit) : destination >= origin ? wrapToQuantity2(`a.baseQuantity * ${convertFactor}`, { a }) : wrapToQuantity2(`a.baseQuantity / ${convertFactor}`, { a }) : isNumber2(a.quantity) ? helpers2.convertToUnit(a.quantity, entityToConvert.unit, b.unit) : destination >= origin ? wrapToQuantity2(`a.quantity * ${convertFactor}`, { a }) : wrapToQuantity2(`a.quantity / ${convertFactor}`, { a });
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
function inferConvertToUnitAsRate2(a, b) {
  const result = convertToUnitAsRate2(a, b);
  const isBaseEntity = b.entity === a.entityBase.entity;
  const entityToConvert = isBaseEntity ? a.entityBase : a.entity;
  const { destination, origin, convertFactor } = unitConvertFactors2(a.entityBase.unit, b);
  return {
    name: convertToUnitRule2.name,
    inputParameters: extractKinds2(a, b),
    question: isNumber2(a.quantity) && isNumber2(a.baseQuantity) ? `P\u0159eve\u010F ${formatNumber2(isBaseEntity ? a.baseQuantity : a.quantity)} ${formatEntity2(entityToConvert)} na ${b.unit}.` : `P\u0159eve\u010F na ${b.unit}.`,
    result,
    options: isNumber2(a.quantity) && isNumber2(a.baseQuantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(isBaseEntity ? a.baseQuantity : a.quantity)} * ${formatNumber2(convertFactor)}`, result: formatNumber2(result.quantity), ok: destination >= origin },
      { tex: `${formatNumber2(isBaseEntity ? a.baseQuantity : a.quantity)} / ${formatNumber2(convertFactor)}`, result: formatNumber2(result.quantity), ok: destination < origin }
    ] : []
  };
}
function roundToRule2(a, b) {
  const order = b.order ?? 1;
  if (order <= 0) {
    throw new Error("Order must be positive");
  }
  return {
    ...a,
    quantity: isNumber2(a.quantity) ? Math.round(a.quantity / order) * order : wrapToQuantity2(`${order} * floor((a.quantity + ${Math.round(order / 2)})/${order})`, { a })
    //@TODO - fix usage of the b.order in expression
  };
}
function inferRoundToRule2(a, b) {
  const result = roundToRule2(a, b);
  return {
    name: roundToRule2.name,
    inputParameters: extractKinds2(a, b),
    question: isNumber2(a.quantity) ? `Zaokrouhli ${formatNumber2(a.quantity)} ${formatEntity2(a)} na ${formatOrder2(b.order)}.` : `Zaokrouhli na ${formatOrder2(b.order)}.`,
    result,
    options: isNumber2(a.quantity) && isNumber2(result.quantity) ? [] : []
  };
}
function inferFloorToRule2(a, b) {
  const result = {
    ...a,
    quantity: isNumber2(a.quantity) ? Math.floor(a.quantity) : wrapToQuantity2(`floor(a.quantity)`, { a })
  };
  return {
    name: "floorRule",
    inputParameters: extractKinds2(a, b),
    question: isNumber2(a.quantity) ? `Zaokrouhli ${formatNumber2(a.quantity)} ${formatEntity2(a)} dol\u016F na cel\xE9 \u010D\xEDslo.` : `Zaokrouhli dol\u016F na cel\xE9 \u010D\xEDslo.`,
    result,
    options: isNumber2(a.quantity) && isNumber2(result.quantity) ? [] : []
  };
}
function inferCeilToRule2(a, b) {
  const result = {
    ...a,
    quantity: isNumber2(a.quantity) ? Math.ceil(a.quantity) : wrapToQuantity2(`ceil(a.quantity)`, { a })
  };
  return {
    name: "ceilRule",
    inputParameters: extractKinds2(a, b),
    question: isNumber2(a.quantity) ? `Zaokrouhli ${formatNumber2(a.quantity)} ${formatEntity2(a)} nahoru na cel\xE9 \u010D\xEDslo.` : `Zaokrouhli nahoru na cel\xE9 \u010D\xEDslo.`,
    result,
    options: isNumber2(a.quantity) && isNumber2(result.quantity) ? [] : []
  };
}
function inferInvertToRule2(a, b) {
  const result = {
    ...a,
    quantity: isNumber2(a.quantity) ? a.quantity * -1 : wrapToQuantity2(`a.quantity * -1`, { a })
  };
  return {
    name: "invertRule",
    inputParameters: extractKinds2(a, b),
    question: isNumber2(a.quantity) ? `P\u0159eve\u010F ${formatNumber2(a.quantity)} ${formatEntity2(a)} na opa\u010Dnou hodnotu.` : `P\u0159eve\u010F na opa\u010Dnou hodnotu.`,
    result,
    options: isNumber2(a.quantity) && isNumber2(result.quantity) ? [] : []
  };
}
function computeQuantityByRatioBase2(a, b) {
  return isNumber2(a.quantity) && isNumber2(b.ratio) ? b.ratio >= 0 ? a.quantity * b.ratio : a.quantity / abs2(b.ratio) : isNumber2(b.ratio) ? b.ratio >= 0 ? wrapToQuantity2(`a.quantity * b.ratio`, { a, b }) : wrapToQuantity2(`a.quantity / abs(b.ratio)`, { a, b }) : wrapToQuantity2(`a.quantity * b.ratio`, { a, b });
}
function computeQuantityByRatioPart2(a, b) {
  return isNumber2(a.quantity) && isNumber2(b.ratio) ? b.ratio > 0 ? a.quantity / b.ratio : a.quantity * abs2(b.ratio) : isNumber2(b.ratio) ? b.ratio > 0 ? wrapToQuantity2(`a.quantity / b.ratio`, { a, b }) : wrapToQuantity2(`a.quantity * abs(b.ratio)`, { a, b }) : wrapToQuantity2(`a.quantity / b.ratio`, { a, b });
}
function ratioCompareRule2(a, b, nthPart) {
  let result;
  if (equalAgent2(a.agent, b.agentB) || a.entity == b.agentB) {
    result = {
      agent: equalAgent2(a.agent, b.agentB) ? mergeAgent2(b.agentB, b.agentA, a.agent) : a.agent,
      entity: a.entity == b.agentB ? b.agentA : a.entity,
      quantity: computeQuantityByRatioBase2(a, b)
    };
  } else if (equalAgent2(a.agent, b.agentA) || a.entity == b.agentA) {
    result = {
      agent: equalAgent2(a.agent, b.agentA) ? mergeAgent2(b.agentA, b.agentB, a.agent) : a.agent,
      entity: a.entity == b.agentA ? b.agentB : a.entity,
      quantity: computeQuantityByRatioPart2(a, b)
    };
  } else if (b.agentA == nthPart?.agent) {
    result = {
      agent: mergeAgent2(b.agentB, b.agentA, a.agent),
      quantity: isNumber2(a.quantity) && isNumber2(b.ratio) ? a.quantity / (abs2(b.ratio) + 1) * abs2(b.ratio) : wrapToQuantity2(`a.quantity / (abs(b.ratio) + 1) * abs(b.ratio)`, { a, b })
    };
  } else {
    result = {
      agent: mergeAgent2(b.agentA, b.agentB, a.agent),
      quantity: isNumber2(a.quantity) && isNumber2(b.ratio) ? a.quantity / (Math.abs(b.ratio) + 1) : wrapToQuantity2(`a.quantity / (abs(b.ratio) + 1)`, { a, b })
    };
  }
  return { ...a, ...result };
}
function inferRatioCompareRule2(a, b, nthPart) {
  const result = ratioCompareRule2(a, b, nthPart);
  return {
    name: ratioCompareRule2.name,
    inputParameters: extractKinds2(a, b, nthPart),
    question: `${computeQuestion2(result.quantity)} ${result.agent} ${result.kind === "rate" ? formatEntity2(result.entity) : formatEntity2(result)}?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.ratio) && isNumber2(result.quantity) ? [
      {
        tex: `${formatNumber2(a.quantity)} * ${formatRatio2(abs2(b.ratio))} `,
        result: formatNumber2(a.quantity * b.ratio),
        ok: [a.agent, a.entity].flat().includes(b.agentB) && b.ratio >= 0 || [a.agent, a.entity].includes(b.agentA) && b.ratio < 0
      },
      {
        tex: `${formatNumber2(a.quantity)} / ${formatRatio2(abs2(b.ratio))}`,
        result: formatNumber2(a.quantity / b.ratio),
        ok: [a.agent, a.entity].flat().includes(b.agentA) && b.ratio >= 0 || [a.agent, a.entity].includes(b.agentB) && b.ratio < 0
      },
      {
        tex: `${formatNumber2(a.quantity)} / (${formatRatio2(abs2(b.ratio))} + 1)`,
        result: formatNumber2(result.quantity),
        ok: ![a.agent, a.entity].flat().includes(b.agentA) && ![a.agent, a.entity].includes(b.agentB) && b.agentA !== nthPart?.agent
      },
      {
        tex: `${formatNumber2(a.quantity)} / (${formatRatio2(abs2(b.ratio))} + 1) * ${formatRatio2(abs2(b.ratio))}`,
        result: formatNumber2(result.quantity),
        ok: b.agentA == nthPart?.agent
      }
    ] : []
  };
}
function transferRule2(a, b, transferOrder) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  const plus = isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity + b.quantity : wrapToQuantity2(`a.quantity + b.quantity`, { a, b });
  const minus = isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity - b.quantity : wrapToQuantity2(`a.quantity - b.quantity`, { a, b });
  const quantity = transferOrder === "before" ? equalAgent2(a.agent, b.agentSender.name) ? plus : minus : equalAgent2(a.agent, b.agentSender.name) ? minus : plus;
  const newAgent = equalAgent2(a.agent, b.agentReceiver.name) ? getAgentName2(b.agentReceiver, transferOrder) : equalAgent2(a.agent, b.agentSender.name) ? getAgentName2(b.agentSender, transferOrder) : a.agent;
  return { kind: "cont", agent: normalizeToAgent2(newAgent), quantity, entity: a.entity };
}
function inferTransferRule2(a, b, transferOrder) {
  const result = transferRule2(a, b, transferOrder);
  return {
    name: transferRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `${computeQuestion2(result.quantity)} ${a.agent}${formatEntity2(result)}?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} ${transferOrder === "before" && equalAgent2(a.agent, b.agentSender.name) ? " + " : " - "} ${formatNumber2(abs2(b.quantity))}`, result: formatNumber2(result.quantity), ok: equalAgent2(a.agent, b.agentSender.name) },
      { tex: `${formatNumber2(a.quantity)} ${transferOrder !== "before" && equalAgent2(a.agent, b.agentSender.name) ? " - " : " + "} ${formatNumber2(abs2(b.quantity))}`, result: formatNumber2(result.quantity), ok: equalAgent2(a.agent, b.agentReceiver.name) }
    ] : []
  };
}
function deltaRule2(a, b, transferOrder) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  const plus = isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity + b.quantity : wrapToQuantity2(`a.quantity + b.quantity`, { a, b });
  const minus = isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity - b.quantity : wrapToQuantity2(`a.quantity - b.quantity`, { a, b });
  const quantity = transferOrder === "before" ? minus : plus;
  const agent = b.agent.name;
  return { kind: "cont", agent: [agent], quantity, entity: a.entity };
}
function inferDeltaRule2(a, b, transferOrder) {
  const result = deltaRule2(a, b, transferOrder);
  return {
    name: deltaRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `${computeQuestion2(result.quantity)} ${result.agent}${formatEntity2(result)}?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} ${transferOrder === "before" ? " - " : " + "} ${formatNumber2(b.quantity)}`, result: formatNumber2(result.quantity), ok: true },
      { tex: `${formatNumber2(a.quantity)} ${transferOrder == "before" ? " + " : " - "} ${formatNumber2(b.quantity)}`, result: formatNumber2(result.quantity), ok: false }
    ] : []
  };
}
function partWholeComplementRule2(a, b) {
  return {
    kind: "ratio",
    whole: b.whole,
    ratio: isNumber2(b.ratio) ? 1 - b.ratio : wrapToRatio2(`1 - b.ratio`, { a, b }),
    part: a.part,
    asPercent: b.asPercent
  };
}
function inferPartWholeComplementRule2(a, b) {
  const result = partWholeComplementRule2(a, b);
  return {
    name: partWholeComplementRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Vyj\xE1d\u0159i ${b.asPercent ? "procentem" : "pom\u011Brem"} ${result.part} z ${result.whole}?`,
    result,
    options: isNumber2(b.ratio) ? [
      { tex: `${formatRatio2(1, b.asPercent)} - ${formatRatio2(b.ratio, b.asPercent)}`, result: formatRatio2(1 - b.ratio, b.asPercent), ok: true },
      { tex: `${formatRatio2(b.ratio, b.asPercent)} - ${formatRatio2(1, b.asPercent)}`, result: formatRatio2(b.ratio - 1, b.asPercent), ok: false }
    ] : []
  };
}
function convertTwoPartRatioToRatioCompareRule2(b, { agent, asPercent }) {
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
    ratio: areNumbers2(b.ratios) ? b.ratios[agentAIndex] / b.ratios[agentBaseIndex] : wrapToRatio2(`b.ratios[${agentAIndex}] / b.ratios[${agentBaseIndex}]`, { b }),
    asPercent
  };
}
function inferConvertTwoPartRatioToRatioCompareRule2(b, { agent, asPercent }) {
  const result = convertTwoPartRatioToRatioCompareRule2(b, { agent, asPercent });
  return {
    name: convertTwoPartRatioToRatioCompareRule2.name,
    inputParameters: extractKinds2(b),
    question: `Porovnej ${result.agentA} a ${result.agentB}?`,
    result,
    options: [
      // { tex: `${formatRatio(1, b.asPercent)} - ${formatRatio(b.ratio, b.asPercent)}`, result: formatRatio(1 - b.ratio, b.asPercent), ok: true },
      // { tex: `${formatRatio(b.ratio, b.asPercent)} - ${formatRatio(1, b.asPercent)}`, result: formatRatio(b.ratio - 1, b.asPercent), ok: false },
    ]
  };
}
function convertPartWholeToRatioCompareRule2(a, agent) {
  return {
    kind: "comp-ratio",
    agentA: a.part,
    agentB: agent,
    ratio: isNumber2(a.ratio) ? a.ratio / (1 - a.ratio) : wrapToRatio2(`a.ratio / (1 - a.ratio)`, { a }),
    asPercent: a.asPercent
  };
}
function inferConvertPartWholeToRatioCompareRule2(a, b) {
  const result = convertPartWholeToRatioCompareRule2(a, b.agent);
  return {
    name: convertPartWholeToRatioCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}?`,
    result,
    options: isNumber2(a.ratio) && isNumber2(result.ratio) ? [
      { tex: `${formatRatio2(a.ratio, a.asPercent)} / (${formatRatio2(1, a.asPercent)} - ${formatRatio2(a.ratio, a.asPercent)})`, result: formatRatio2(result.ratio, result.asPercent), ok: true },
      { tex: `${formatRatio2(1, a.asPercent)} - ${formatRatio2(a.ratio, a.asPercent)}`, result: formatRatio2(result.ratio, result.asPercent), ok: false }
    ] : []
  };
}
function togglePartWholeAsPercentRule2(b) {
  return {
    ...b,
    asPercent: !!!b.asPercent
  };
}
function inferTogglePartWholeAsPercentRule2(b) {
  const result = togglePartWholeAsPercentRule2(b);
  return {
    name: togglePartWholeAsPercentRule2.name,
    inputParameters: extractKinds2(b),
    question: `Vyj\xE1d\u0159i ${!b.asPercent ? "procentem" : "pom\u011Brem"}?`,
    result,
    options: isNumber2(b.ratio) && isNumber2(result.ratio) ? [
      { tex: `${formatRatio2(b.ratio, b.asPercent)} * 100`, result: formatRatio2(result.ratio, result.asPercent), ok: true },
      { tex: `${formatRatio2(b.ratio, b.asPercent)} / 100`, result: formatRatio2(result.ratio, result.asPercent), ok: false }
    ] : []
  };
}
function invertRatioCompareRule2(b) {
  return {
    kind: "comp-ratio",
    agentA: b.agentB,
    agentB: b.agentA,
    ratio: isNumber2(b.ratio) ? 1 / b.ratio : wrapToRatio2(`1 / b.ratio`, { b }),
    asPercent: b.asPercent
  };
}
function inferInvertRatioCompareRule2(b) {
  const result = invertRatioCompareRule2(b);
  return {
    name: invertRatioCompareRule2.name,
    inputParameters: extractKinds2(b),
    question: `Obra\u0165 porovn\xE1n\xED ${result.agentA} a ${result.agentB}?`,
    result,
    options: isNumber2(b.ratio) && isNumber2(result.ratio) ? [
      { tex: `1 / ${formatRatio2(b.ratio, b.asPercent)}`, result: formatRatio2(result.ratio, result.asPercent), ok: true },
      { tex: `${formatRatio2(b.ratio, b.asPercent)} / 100`, result: formatRatio2(b.ratio - 1, b.asPercent), ok: false }
    ] : []
  };
}
function convertPartToPartToPartWholeRule2(a, b, asPercent) {
  if (!b.parts.includes(a.agent)) {
    throw `Missing part ${a.agent} , ${b.parts.join()}.`;
  }
  const index = b.parts.indexOf(a.agent);
  return {
    kind: "ratio",
    whole: b.whole,
    ratio: areNumbers2(b.ratios) ? b.ratios[index] / b.ratios.reduce((out, d) => out += d, 0) : wrapToRatio2(`b.ratios[${index}] / (${b.ratios.map((d, i) => `x${i + 1}`).join(" + ")})`, { b, ...Object.fromEntries(b.ratios.map((d, i) => [`x${i + 1}`, d])) }),
    part: b.parts[index],
    asPercent
  };
}
function inferConvertPartToPartToPartWholeRule2(a, b, last2) {
  const result = convertPartToPartToPartWholeRule2(a, b, last2.asPercent);
  const index = b.parts.indexOf(a.agent);
  return {
    name: convertPartToPartToPartWholeRule2.name,
    inputParameters: extractKinds2(a, b, last2),
    question: `Vyj\xE1d\u0159i ${last2.asPercent ? "procentem" : "pom\u011Brem"} ${result.part} z ${result.whole}?`,
    result,
    options: areNumbers2(b.ratios) && isNumber2(result.ratio) ? [
      { tex: `${formatNumber2(b.ratios[index])} / (${b.ratios.map((d) => formatNumber2(d)).join(" + ")})`, result: formatRatio2(result.ratio, result.asPercent), ok: true },
      { tex: `${formatNumber2(b.ratios[index])} * (${b.ratios.map((d) => formatNumber2(d)).join(" + ")})`, result: formatRatio2(result.ratio, result.asPercent), ok: false }
    ] : []
  };
}
function ratioCompareToCompareRule2(a, b) {
  if (!(a.agentA == b.agentA && a.agentB == b.agentB || a.agentA == b.agentB && a.agentB == b.agentA)) {
    throw "Uncompatible compare rules. Absolute compare agent does not match relative compare agent";
  }
  const agent = a.agentB === b.agentA ? b.agentA : b.agentB;
  if (isNumber2(a.ratio) && isNumber2(b.quantity)) {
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
    quantity: isNumber2(a.ratio) && isNumber2(b.quantity) ? abs2(b.quantity / (a.ratio - 1)) : wrapToQuantity2(`abs(b.quantity / (a.ratio - 1))`, { a, b })
  };
}
function inferRatioCompareToCompareRule2(a, b, last2) {
  const result = ratioCompareToCompareRule2(a, b);
  return {
    name: ratioCompareToCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: containerQuestion2(result),
    result,
    options: isNumber2(a.ratio) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(abs2(b.quantity))} / ${formatRatio2(abs2(a.ratio - 1))}`, result: formatNumber2(result.quantity), ok: true },
      { tex: `${formatNumber2(abs2(b.quantity))} / ${formatRatio2(abs2(1 - a.ratio))}`, result: formatNumber2(abs2(b.quantity / (1 - a.ratio))), ok: false }
    ] : []
  };
}
function transitiveCompareRule2(a, b) {
  if (a.entity != b.agentA && a.entity != b.agentB) {
    throw `Mismatch entity with ${a.agentA} with agents ${b.agentA}, ${b.agentB}`;
  }
  return {
    ...a,
    entity: a.entity == b.agentA ? b.agentB : b.agentA,
    quantity: a.entity == b.agentA ? computeQuantityByRatioPart2(a, b) : computeQuantityByRatioBase2(a, b)
  };
}
function inferTransitiveCompareRule2(a, b) {
  const result = transitiveCompareRule2(a, b);
  return {
    name: transitiveCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}. O kolik ${result.entity}?`,
    result,
    options: isNumber2(b.ratio) && isNumber2(a.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} * ${formatRatio2(abs2(b.ratio))}`, result: formatNumber2(a.quantity * b.ratio), ok: [a.entity].includes(b.agentB) && b.ratio >= 0 || [a.entity].includes(b.agentA) && b.ratio < 0 },
      { tex: `${formatNumber2(a.quantity)} / ${formatRatio2(abs2(b.ratio))}`, result: formatNumber2(a.quantity / b.ratio), ok: [a.entity].includes(b.agentA) && b.ratio >= 0 || [a.entity].includes(b.agentB) && b.ratio < 0 }
    ] : []
  };
}
function compRatiosToCompRule2(a, b, nthPart) {
  const aIndex = a.parts.indexOf(b.agentA);
  const bIndex = a.parts.indexOf(b.agentB);
  if (aIndex === -1 || bIndex === -1) {
    throw `Missing parts to compare ${a.parts.join(",")}, required parts ${b.agentA, b.agentB}`;
  }
  if (isNumber2(b.quantity) && areNumbers2(a.ratios)) {
    const diff = a.ratios[aIndex] - a.ratios[bIndex];
    if (!(diff > 0 && b.quantity > 0 || diff < 0 && b.quantity < 0 || diff == 0 && b.quantity == 0)) {
      throw `Uncompatible compare rules. Absolute compare ${b.quantity} between ${b.agentA} a ${b.agentB} does not match relative compare.`;
    }
  }
  const lastIndex = nthPart?.agent != null ? a.parts.findIndex((d) => d === nthPart.agent) : aIndex > bIndex ? aIndex : bIndex;
  const nthPartAgent = a.parts[lastIndex];
  return {
    kind: "cont",
    agent: [nthPartAgent],
    entity: b.entity,
    unit: b.unit,
    quantity: isNumber2(b.quantity) && areNumbers2(a.ratios) ? abs2(b.quantity / (a.ratios[aIndex] - a.ratios[bIndex])) * a.ratios[lastIndex] : wrapToQuantity2(`abs(b.quantity / (a.ratios[${aIndex}] - a.ratios[${bIndex}])) * a.ratios[${lastIndex}]`, { a, b })
  };
}
function inferCompRatiosToCompRule2(a, b, nthPart) {
  const result = compRatiosToCompRule2(a, b, nthPart);
  const aIndex = a.parts.indexOf(b.agentA);
  const bIndex = a.parts.indexOf(b.agentB);
  const lastIndex = nthPart?.agent != null ? a.parts.findIndex((d) => d === nthPart.agent) : aIndex > bIndex ? aIndex : bIndex;
  return {
    name: compRatiosToCompRule2.name,
    inputParameters: extractKinds2(a, b, nthPart),
    question: containerQuestion2(result),
    result,
    options: areNumbers2(a.ratios) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(abs2(b.quantity))} / |${formatNumber2(a.ratios[aIndex])} - ${formatNumber2(a.ratios[bIndex])}| * ${formatNumber2(a.ratios[lastIndex])}`, result: formatNumber2(result.quantity), ok: true }
    ] : []
  };
}
function proportionRule2(a, b) {
  return {
    ...a,
    ...b.inverse && { ratio: isNumber2(a.ratio) ? 1 / a.ratio : wrapToRatio2(`1 / a.ratio`, { a }) }
  };
}
function inferProportionRule2(a, b) {
  const result = proportionRule2(a, b);
  return {
    name: proportionRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Jak\xFD je vztah mezi veli\u010Dinami ${b.entities?.join(" a ")}?. Porovnej ${a.agentA} a ${a.agentB}. Kolikr\xE1t?`,
    result,
    options: isNumber2(a.ratio) ? [
      { tex: `${formatRatio2(a.ratio)}`, result: formatRatio2(a.ratio), ok: !b.inverse },
      { tex: `1 / ${formatRatio2(a.ratio)}`, result: formatRatio2(1 / a.ratio), ok: b.inverse }
    ] : []
  };
}
function proportionTwoPartRatioRule2(a, b) {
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
function inferProportionTwoPartRatioRule2(a, b) {
  const result = proportionTwoPartRatioRule2(a, b);
  return {
    name: proportionTwoPartRatioRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Jak\xFD je vztah mezi veli\u010Dinami? ${b.entities?.join(" a ")}`,
    result,
    options: []
  };
}
function invertRatiosRule2(a, b) {
  if (!areNumbers2(a.ratios)) {
    throw `invertRatiosRule is not support by non quantity type`;
  }
  return {
    kind: "ratios",
    whole: b.agent,
    parts: a.parts,
    ratios: a.ratios.map((d) => 1 / d)
  };
}
function inferInvertRatiosRule2(a, b) {
  if (!areNumbers2(a.ratios)) {
    throw `invertRatiosRule is not support by non quantity type`;
  }
  const result = mapRationsByFactorRule2(invertRatiosRule2(a, b), lcdCalc2(a.ratios));
  return {
    name: invertRatiosRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `P\u0159eve\u010F pom\u011Bry na obracen\xE9 hodnoty.`,
    result,
    options: areNumbers2(a.ratios) ? [] : []
  };
}
function inferReverseRatiosRule2(a, b) {
  const result = {
    ...a,
    ratios: a.ratios.toReversed(),
    parts: a.parts.toReversed()
  };
  return {
    name: "reverseRatiosRule",
    inputParameters: extractKinds2(a, b),
    question: `Oto\u010D \u010Dleny pom\u011Bru.`,
    result,
    options: areNumbers2(a.ratios) ? [] : []
  };
}
function partToWholeRule2(a, b) {
  if (!(matchAgent2(b.whole, a) || matchAgent2(b.part, a))) {
    throw `Mismatch entity ${[a.agent, a.entity].join()} any of ${[b.whole, b.part].join()}`;
  }
  return matchAgent2(b.whole, a) ? {
    kind: "cont",
    agent: [b.part],
    entity: a.entity,
    quantity: isNumber2(a.quantity) && isNumber2(b.ratio) ? a.quantity * b.ratio : wrapToQuantity2(`a.quantity * b.ratio`, { a, b }),
    unit: a.unit
  } : {
    kind: "cont",
    agent: [b.whole],
    entity: a.entity,
    quantity: isNumber2(a.quantity) && isNumber2(b.ratio) ? a.quantity / b.ratio : wrapToQuantity2(`a.quantity / b.ratio`, { a, b }),
    unit: a.unit
  };
}
function inferPartToWholeRule2(a, b) {
  const result = partToWholeRule2(a, b);
  return {
    name: partToWholeRule2.name,
    inputParameters: extractKinds2(a, b),
    question: containerQuestion2(result),
    result,
    options: isNumber2(a.quantity) && isNumber2(b.ratio) && isNumber2(result.quantity) ? [
      { tex: `${formatRatio2(b.ratio)} * ${formatNumber2(a.quantity)}`, result: formatNumber2(result.quantity), ok: matchAgent2(b.whole, a) },
      { tex: `${formatNumber2(a.quantity)} / ${formatRatio2(b.ratio)}`, result: formatNumber2(a.quantity / b.ratio), ok: !matchAgent2(b.whole, a) }
    ] : []
  };
}
function rateRule2(a, rate) {
  const aEntity = a.kind == "cont" ? toEntity2(a) : a.kind === "quota" ? a.entityQuota : a.entity;
  if (!(isSameEntity2(aEntity, rate.entity) || isSameEntity2(aEntity, rate.entityBase))) {
    throw `Mismatch entity ${formatEntity2(aEntity)} any of ${formatEntity2(rate.entity)}, ${formatEntity2(rate.entityBase)}`;
  }
  const isEntityBase22 = isSameEntity2(aEntity, rate.entity);
  const isUnitRate = rate.baseQuantity === 1;
  return {
    kind: "cont",
    agent: Array.isArray(a.agent) ? mergeAgents2(a.agent, rate.agent) : normalizeToAgent2(a.agent),
    entity: isEntityBase22 ? rate.entityBase.entity : rate.entity.entity,
    unit: isEntityBase22 ? rate.entityBase.unit : rate.entity.unit,
    quantity: isEntityBase22 ? isNumber2(a.quantity) && isNumber2(rate.quantity) && isNumber2(rate.baseQuantity) ? a.quantity / (!isUnitRate ? rate.quantity / rate.baseQuantity : rate.quantity) : !isUnitRate ? wrapToQuantity2(`a.quantity / (rate.quantity/rate.baseQuantity)`, { a, rate }) : wrapToQuantity2(`a.quantity / rate.quantity`, { a, rate }) : isNumber2(a.quantity) && isNumber2(rate.quantity) && isNumber2(rate.baseQuantity) ? a.quantity * (!isUnitRate ? rate.quantity / rate.baseQuantity : rate.quantity) : !isUnitRate ? wrapToQuantity2(`a.quantity * (rate.quantity/rate.baseQuantity)`, { a, rate }) : wrapToQuantity2(`a.quantity * rate.quantity`, { a, rate })
  };
}
function inferRateRule2(a, rate) {
  const result = rateRule2(a, rate);
  const aEntity = a.kind == "cont" ? a.entity : a.kind === "quota" ? a.agent : a.entity.entity;
  const isUnitRate = rate.baseQuantity === 1;
  return {
    name: rateRule2.name,
    inputParameters: extractKinds2(a, rate),
    question: containerQuestion2(result),
    result,
    options: isNumber2(a.quantity) && isNumber2(rate.quantity) && isNumber2(result.quantity) && isNumber2(rate.baseQuantity) ? [
      { tex: `${formatNumber2(a.quantity)} * ${formatNumber2(rate.quantity)}`, result: formatNumber2(result.quantity), ok: isUnitRate && aEntity !== rate.entity.entity },
      ...!isUnitRate ? [{ tex: `${formatNumber2(a.quantity)} * (${formatNumber2(rate.quantity)}/${formatNumber2(rate.baseQuantity)})`, result: formatNumber2(result.quantity), ok: !isUnitRate && aEntity !== rate.entity.entity }] : [],
      { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(rate.quantity)}`, result: formatNumber2(result.quantity), ok: isUnitRate && aEntity === rate.entity.entity },
      ...!isUnitRate ? [{ tex: `${formatNumber2(a.quantity)} / (${formatNumber2(rate.quantity)}/${formatNumber2(rate.baseQuantity)})`, result: formatNumber2(result.quantity), ok: !isUnitRate && aEntity === rate.entity.entity }] : []
    ] : []
  };
}
function toQuotaRule2(a, quota, last2) {
  const isQuota = isSameEntity2(a, quota);
  const quantity = isNumber2(a.quantity) && isNumber2(quota.quantity) ? Math.floor(a.quantity / quota.quantity) : wrapToQuantity2(`floor(a.quantity / quota.quantity)`, { a, quota });
  return {
    kind: "quota",
    agent: normalizeToAgent2(a.agent),
    entity: isQuota ? last2.entity ?? toEntity2("skupin") : toEntity2(quota.entity),
    entityQuota: toEntity2(a),
    quantity: isQuota ? quantity : quota.quantity,
    baseQuantity: 1,
    restQuantity: isNumber2(a.quantity) && isNumber2(quota.quantity) ? a.quantity % quota.quantity : wrapToQuantity2(`a.quantity % quota.quantity`, { a, quota }),
    moduloType: "floor",
    quotaQuantity: isQuota ? quota.quantity : quantity
  };
}
function inferToQuotaRule2(a, quota, last2) {
  const result = toQuotaRule2(a, quota, last2);
  const isQuota = isSameEntity2(a, quota);
  if (isNumber2(a.quantity) && isNumber2(quota.quantity) && isNumber2(result.quantity)) {
    return {
      name: toQuotaRule2.name,
      inputParameters: extractKinds2(a, quota),
      question: `Rozd\u011Bl ${formatNumber2(a.quantity)} ${formatEntity2({ entity: a.entity, unit: a.unit })} postupn\u011B na ${isQuota ? `skupiny velikosti ${formatNumber2(quota.quantity)} ${formatEntity2({ entity: quota.entity, unit: quota.unit })}` : `${formatNumber2(quota.quantity)} ${formatEntity2({ entity: quota.entity, unit: quota.unit })}`}`,
      result,
      options: [
        { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(quota.quantity)}`, result: formatNumber2(result.quantity), ok: true },
        { tex: `${formatNumber2(quota.quantity)} / ${formatNumber2(a.quantity)}`, result: formatNumber2(result.quantity), ok: false }
      ]
    };
  } else {
    return resultAsQuestion2(result, { name: toQuotaRule2.name, inputParameters: extractKinds2(a, quota) });
  }
}
function rateQuotaRule2(a, rate, moduloType = "floor") {
  const aEntity = a.entity;
  if (!(aEntity === rate.entity.entity)) {
    throw `Mismatch entity ${aEntity} any of ${rate.entity.entity}, ${rate.entityBase.entity}`;
  }
  const isUnitRate = rate.baseQuantity === 1;
  let quantities;
  if (moduloType === "ceil") {
    quantities = {
      quantity: isNumber2(a.quantity) && isNumber2(rate.quantity) && isNumber2(rate.baseQuantity) ? isUnitRate ? Math.ceil(a.quantity / rate.quantity) : Math.ceil(a.quantity / rate.quantity) * rate.baseQuantity : isUnitRate ? wrapToQuantity2(`ceil(a.quantity / rate.quantity)`, { a, rate }) : wrapToQuantity2(`ceil(a.quantity / rate.quantity) * rate.baseQuantity`, { a, rate }),
      restQuantity: isNumber2(a.quantity) && isNumber2(rate.quantity) ? a.quantity - rate.quantity * Math.ceil(a.quantity / rate.quantity) : wrapToQuantity2(`a.quantity - rate.quantity * ceil(a.quantity / rate.quantity)`, { a, rate })
    };
  } else if (moduloType === "floor") {
    quantities = {
      quantity: isNumber2(a.quantity) && isNumber2(rate.quantity) && isNumber2(rate.baseQuantity) ? isUnitRate ? Math.floor(a.quantity / rate.quantity) : Math.floor(a.quantity / rate.quantity) * rate.baseQuantity : isUnitRate ? wrapToQuantity2(`floor(a.quantity / rate.quantity)`, { a, rate }) : wrapToQuantity2(`floor(a.quantity / rate.quantity) * rate.baseQuantity`, { a, rate }),
      restQuantity: isNumber2(a.quantity) && isNumber2(rate.quantity) ? a.quantity - rate.quantity * Math.floor(a.quantity / rate.quantity) : wrapToQuantity2(`a.quantity - rate.quantity * floor(a.quantity / rate.quantity)`, { a, rate })
    };
  } else {
    throw `Not supported moduloType:${moduloType}`;
  }
  return {
    kind: "quota",
    agent: normalizeToAgent2(a.agent),
    entity: rate.entityBase,
    entityQuota: rate.entity,
    quotaQuantity: rate.quantity,
    quantity: quantities.quantity,
    baseQuantity: rate.baseQuantity,
    restQuantity: quantities.restQuantity,
    moduloType
  };
}
function inferRateQuotaRule2(a, rate, last2) {
  const result = rateQuotaRule2(a, rate, last2?.moduloType);
  const aEntity = a.entity;
  const isUnitRate = rate.baseQuantity === 1;
  return {
    name: rateRule2.name,
    inputParameters: extractKinds2(a, rate),
    question: isNumber2(a.quantity) && isNumber2(rate.quantity) && isNumber2(result.quantity) ? `Rozd\u011Bl ${formatNumber2(a.quantity)} ${formatEntity2({ entity: a.entity, unit: a.unit })} postupn\u011B na skupiny velikosti ${formatNumber2(rate.quantity)} ${formatEntity2(rate.entity)}` : "",
    result,
    options: isNumber2(a.quantity) && isNumber2(rate.quantity) && isNumber2(result.quantity) && isNumber2(rate.baseQuantity) ? [
      { tex: `floor(${formatNumber2(a.quantity)} * ${formatNumber2(rate.quantity)})`, result: formatNumber2(result.quantity), ok: isUnitRate && aEntity !== rate.entity.entity },
      ...!isUnitRate ? [{ tex: `floor(${formatNumber2(a.quantity)} / ${formatNumber2(rate.baseQuantity)}) * ${formatNumber2(rate.quantity)}`, result: formatNumber2(result.quantity), ok: !isUnitRate && aEntity !== rate.entity.entity }] : [],
      { tex: `ceil(${formatNumber2(a.quantity)} / ${formatNumber2(rate.quantity)})`, result: formatNumber2(result.quantity), ok: isUnitRate && aEntity === rate.entity.entity },
      ...!isUnitRate ? [{ tex: `ceil(${formatNumber2(a.quantity)} / ${formatNumber2(rate.quantity)}) * ${formatNumber2(rate.baseQuantity)}`, result: formatNumber2(result.quantity), ok: !isUnitRate && aEntity === rate.entity.entity }] : []
    ] : []
  };
}
function inferRestQuantity2(quota, rest) {
  const result = {
    kind: "cont",
    agent: normalizeToAgent2(rest.agent ?? quota.agent),
    entity: quota.entityQuota.entity,
    unit: quota.entityQuota.unit,
    quantity: quota.restQuantity
  };
  return {
    name: "inferRestQuantity",
    inputParameters: extractKinds2(quota, rest),
    question: containerQuestion2(result),
    result,
    options: []
  };
}
function inferQuotaQuantity2(quota, rest) {
  const result = {
    kind: "cont",
    agent: normalizeToAgent2(rest.agent ?? quota.agent),
    entity: quota.entityQuota.entity,
    unit: quota.entityQuota.unit,
    quantity: quota.quotaQuantity
  };
  return {
    name: "inferQuotaQuantity",
    inputParameters: extractKinds2(quota, rest),
    question: containerQuestion2(result),
    result,
    options: []
  };
}
function toPartWholeRatio2(part, whole, asPercent) {
  const toAgent = (predicate) => {
    const agent = normalizeToAgent2(predicate.agent);
    const entities = predicate.kind == "rate" ? [predicate.entityBase.entity] : predicate.kind == "quota" ? [predicate.entityQuota.entity] : [];
    return agent.concat(entities);
  };
  return {
    kind: "ratio",
    part: joinAgent2(toAgent(part)),
    whole: joinAgent2(toAgent(whole)),
    ratio: isNumber2(part.quantity) && isNumber2(whole.quantity) ? part.quantity / whole.quantity : wrapToRatio2(`part.quantity / whole.quantity`, { part, whole }),
    asPercent
  };
}
function inferToPartWholeRatio2(part, whole, last2) {
  const result = toPartWholeRatio2(part, whole, last2.asPercent);
  return {
    name: toPartWholeRatio2.name,
    inputParameters: extractKinds2(part, whole, last2),
    question: `Vyj\xE1d\u0159i ${last2.asPercent ? "procentem" : "pom\u011Brem"} ${part.agent} z ${whole.agent}?`,
    result,
    options: isNumber2(part.quantity) && isNumber2(whole.quantity) && isNumber2(result.ratio) ? [
      { tex: `${formatNumber2(whole.quantity)} / ${formatNumber2(part.quantity)} ${last2.asPercent ? " * 100" : ""}`, result: last2.asPercent ? formatNumber2(result.ratio * 100) : formatRatio2(result.ratio), ok: false },
      { tex: `${formatNumber2(part.quantity)} / ${formatNumber2(whole.quantity)} ${last2.asPercent ? " * 100" : ""}`, result: last2.asPercent ? formatNumber2(result.ratio * 100) : formatRatio2(result.ratio), ok: true }
    ] : []
  };
}
function compareDiffRuleEx2(a, b) {
  const plus = isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity + b.quantity : wrapToQuantity2(`a.quantity + b.quantity`, { a, b });
  const minus = isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity - b.quantity : wrapToQuantity2(`a.quantity - b.quantity`, { a, b });
  return equalAgent2(a.agent, b.minuend) ? minus : plus;
}
function compareDiffRule2(a, b) {
  if (!(equalAgent2(a.agent, b.minuend) || equalAgent2(a.agent, b.subtrahend))) {
    throw `CompareDiff: Mismatch agents ${a.agent} any of ${b.minuend} ${b.subtrahend}`;
  }
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  return {
    kind: "cont",
    agent: equalAgent2(a.agent, b.minuend) ? b.subtrahend : b.minuend,
    quantity: compareDiffRuleEx2(a, b),
    entity: b.entity
  };
}
function inferCompareDiffRule2(a, b) {
  const result = compareDiffRule2(a, b);
  return {
    name: compareDiffRule2.name,
    inputParameters: extractKinds2(a, b),
    question: containerQuestion2(result),
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} - ${formatNumber2(b.quantity)}`, result: formatNumber2(a.quantity - b.quantity), ok: equalAgent2(a.agent, b.minuend) },
      { tex: `${formatNumber2(a.quantity)} + ${formatNumber2(b.quantity)}`, result: formatNumber2(a.quantity + b.quantity), ok: !equalAgent2(a.agent, b.minuend) }
    ] : []
  };
}
function sumRule2(items, b) {
  if (items.every((d) => isRatioPredicate2(d))) {
    const bases = items.every((d) => d.kind === "ratio") ? items.map((d) => d.whole) : items.map((d) => d.agentB);
    if (bases.filter(unique2).length == bases.length) {
      throw `Sum only part to whole ratio with the same whole ${bases}`;
    }
    ;
    const ratios = items.map((d) => d.ratio);
    const ratio = areNumbers2(ratios) ? ratios.reduce((out, d) => out += d, 0) : wrapToRatio2(items.map((d, i) => `x${i + 1}.quantity`).join(" + "), Object.fromEntries(items.map((d, i) => [`x${i + 1}`, d])));
    return items.every((d) => d.kind === "ratio") ? { kind: "ratio", whole: bases[0], ratio, part: joinAgent2(b.wholeAgent), asPercent: items[0].asPercent } : { kind: "comp-ratio", agentA: joinAgent2(b.wholeAgent), agentB: bases[0], ratio, asPercent: items[0].asPercent };
  } else if (items.every((d) => isQuantityPredicate2(d))) {
    if (items.every((d) => isQuotaPredicate2(d))) {
      const values = items.map((d) => [d.quantity, d.quotaQuantity]);
      const quantity = areTupleNumbers2(values) ? values.reduce((out, [q, quotaQ]) => out += q * quotaQ, 0) : wrapToQuantity2(items.map((d, i) => `x${i + 1}.quantity * x${i + 1}.quotaQuantity`).join(" + "), Object.fromEntries(items.map((d, i) => [`x${i + 1}`, d])));
      return {
        kind: "cont",
        agent: normalizeToAgent2(b.wholeAgent),
        quantity,
        entity: b.wholeEntity != null ? b.wholeEntity.entity : items[0].entityQuota.entity,
        unit: b.wholeEntity != null ? b.wholeEntity.unit : items[0].entityQuota.unit
      };
    } else {
      const values = items.map((d) => d.quantity);
      const quantity = areNumbers2(values) ? values.reduce((out, d) => out += d, 0) : wrapToQuantity2(items.map((d, i) => `x${i + 1}.quantity`).join(" + "), Object.fromEntries(items.map((d, i) => [`x${i + 1}`, d])));
      if (items.every((d) => isRatePredicate2(d))) {
        const { entity, entityBase } = items[0];
        return { kind: "rate", agent: normalizeToAgent2(b.wholeAgent), quantity, entity, entityBase, baseQuantity: 1 };
      } else {
        if (b.kind !== "sum-combine") {
          const itemsEntities = items.map((d) => d.entity);
          if (b.wholeEntity === null && itemsEntities.filter(unique2).length !== 1) {
            throw `All predicates should have the same entity ${itemsEntities.map((d) => JSON.stringify(d)).join("")}.`;
          }
        }
        return {
          kind: "cont",
          agent: normalizeToAgent2(b.wholeAgent),
          quantity,
          entity: b.wholeEntity != null ? b.wholeEntity.entity : items[0].entity,
          unit: b.wholeEntity != null ? b.wholeEntity.unit : items[0].unit
        };
      }
    }
  }
}
function inferSumRule2(items, b) {
  const result = sumRule2(items, b);
  const isQuantity = isQuantityPredicate2(result);
  return {
    name: sumRule2.name,
    inputParameters: extractKinds2(...items, b),
    question: result.kind === "cont" ? containerQuestion2(result) : result.kind === "rate" ? `${computeQuestion2(result.quantity)} ${result.agent}?` : result.kind === "ratio" ? `${computeQuestion2(result.ratio)} ${result.part} z ${result.whole}?` : `${computeQuestion2(result.ratio)} kolikr\xE1t ${result.agentA} v\xEDce nebo m\xE9n\u011B ne\u017E ${result.agentB}?`,
    result,
    options: items.every((d) => isQuotaPredicate2(d)) ? [] : isQuantity && isNumber2(result.quantity) || isRatioPredicate2(result) && isNumber2(result.ratio) ? [
      {
        tex: items.map((d) => isQuantity ? formatNumber2(d.quantity) : formatRatio2(d.ratio, d.percent)).join(" + "),
        result: isQuantity ? isNumber2(result.quantity) ? formatNumber2(result.quantity) : "N/A" : isNumber2(result.ratio) ? formatRatio2(result.ratio, result.asPercent) : "N/A",
        ok: true
      },
      {
        tex: items.map((d) => isQuantity ? formatNumber2(d.quantity) : formatRatio2(d.ratio, d.percent)).join(" * "),
        result: isQuantity ? isNumber2(result.quantity) ? formatNumber2(result.quantity) : "N/A" : isNumber2(result.ratio) ? formatRatio2(result.ratio, result.asPercent) : "N/A",
        ok: false
      }
    ] : []
  };
}
function productRule2(items, b) {
  const values = items.map((d) => d.quantity);
  const entity = b.wholeEntity != null ? b.wholeEntity : items.find((d) => d.entity != null && d.entity != "");
  const convertedEntity = entity != null ? toEntity2(entity) : { entity: "", unit: void 0 };
  return {
    kind: "cont",
    agent: normalizeToAgent2(b.wholeAgent),
    quantity: areNumbers2(values) ? values.reduce((out, d) => out *= d, 1) : wrapToQuantity2(items.map((d, i) => `y${i + 1}.quantity`).join(" * "), Object.fromEntries(items.map((d, i) => [`y${i + 1}`, d]))),
    entity: convertedEntity.entity,
    unit: convertedEntity.unit
  };
}
function inferProductRule2(items, b) {
  const result = productRule2(items, b);
  const values = items.map((d) => d.quantity);
  return {
    name: productRule2.name,
    inputParameters: extractKinds2(...items, b),
    question: containerQuestion2(result),
    result,
    options: areNumbers2(values) ? [
      { tex: values.map((d) => formatNumber2(d)).join(" * "), result: formatNumber2(values.reduce((out, d) => out *= d, 1)), ok: true },
      { tex: values.map((d) => formatNumber2(d)).join(" + "), result: formatNumber2(values.reduce((out, d) => out += d, 0)), ok: false }
    ] : []
  };
}
function gcdRule2(items, b) {
  const values = items.map((d) => d.quantity);
  return {
    kind: "cont",
    agent: [b.agent],
    quantity: areNumbers2(values) ? gcdCalc2(values) : wrapToQuantity2(`gcd(${items.map((d, i) => `y${i + 1}.quantity`).join(",")})`, Object.fromEntries(items.map((d, i) => [`y${i + 1}`, d]))),
    entity: b.entity,
    unit: b.unit
  };
}
function inferGcdRule2(items, b) {
  const result = gcdRule2(items, b);
  const values = items.map((d) => d.quantity);
  return {
    name: gcdRule2.name,
    inputParameters: extractKinds2(b),
    question: containerQuestion2(result),
    result,
    options: areNumbers2(values) && isNumber2(result.quantity) ? [
      { tex: gcdFromPrimeFactors2(primeFactorization2(values)).join(" * "), result: formatNumber2(result.quantity), ok: true }
      //{ tex: lcdFromPrimeFactors(factors).join(" * "), result: formatNumber(result.quantity), ok: false },
    ] : []
  };
}
function lcdRule2(items, b) {
  const values = items.map((d) => d.quantity);
  return {
    kind: "cont",
    agent: [b.agent],
    quantity: areNumbers2(values) ? lcdCalc2(values) : wrapToQuantity2(`lcd(${items.map((d, i) => `y${i + 1}.quantity`).join(",")})`, Object.fromEntries(items.map((d, i) => [`y${i + 1}`, d]))),
    entity: b.entity,
    unit: b.unit
  };
}
function inferLcdRule2(items, b) {
  const result = lcdRule2(items, b);
  const values = items.map((d) => d.quantity);
  return {
    name: lcdRule2.name,
    inputParameters: extractKinds2(...items, b),
    question: containerQuestion2(result),
    result,
    options: areNumbers2(values) && isNumber2(result.quantity) ? [
      { tex: lcdFromPrimeFactors2(primeFactorization2(values)).join(" * "), result: formatNumber2(result.quantity), ok: true }
      //{ tex: gcdFromPrimeFactors(factors).join(" * "), result: formatNumber(result.quantity), ok: false },
    ] : []
  };
}
function tupleRule2(items, last2) {
  const result = { kind: "tuple", agent: last2.agent, items };
  return {
    name: "tupleRule",
    inputParameters: extractKinds2(...items),
    question: `Seskup v\xEDce objekt\u016F do jednoho slo\u017Een\xE9ho objektu.`,
    result,
    options: []
  };
}
function splitDecimalAndFractionPartsRule2(value) {
  const decimal = Math.floor(value);
  const fraction = value - decimal;
  return [decimal, fraction];
}
function inferSplitDecimalAndFractionPartsRule2(a, b) {
  const quantity = isNumber2(a.quantity) ? b.kind === "number-decimal-part" ? splitDecimalAndFractionPartsRule2(a.quantity)[0] : splitDecimalAndFractionPartsRule2(a.quantity)[1] : b.kind === "number-decimal-part" ? wrapToQuantity2(`floor(${a.quantity})`, { a }) : wrapToQuantity2(`(${a.quantity}) - floor(${a.quantity})`, { a });
  const result = {
    ...a,
    agent: normalizeToAgent2(b?.agent ?? a.agent),
    quantity
  };
  return {
    name: "splitDecimalAndFractionPartsRule",
    inputParameters: extractKinds2(a),
    question: `Rozd\u011Bl \u010D\xEDslo na celo\u010D\xEDselnou a desetinnou \u010D\xE1st. Vra\u0165 ${b.kind === "number-decimal-part" ? "celo\u010D\xEDselnou" : "desetinnou"} \u010D\xE1st.`,
    result,
    options: []
  };
}
function toSequenceRule2(items) {
  const values = items.map((d) => d.quantity);
  if (!areNumbers2(values)) {
    throw "sequenceRule does not support non quantity type";
  }
  if (new Set(items.map((d) => d.entity)).size > 1) {
    throw `Mismatch entity ${items.map((d) => d.entity).join()}`;
  }
  const type = sequencer2(values);
  return { kind: "sequence", type, entity: items[0].entity };
}
function inferToSequenceRule2(items) {
  const result = toSequenceRule2(items);
  return {
    name: toSequenceRule2.name,
    inputParameters: extractKinds2(...items),
    question: `Hledej vzor opakov\xE1n\xED. Jak\xFD je vztah mezi sousedn\xEDmi \u010Dleny?`,
    result,
    options: sequenceOptions2(result.type)
  };
}
function toCompareRule2(a, b) {
  const aEntity = a.kind === "rate" ? a.entity : a.kind === "quota" ? a.entityQuota : { entity: a.entity, unit: a.unit };
  const bEntity = b.kind === "rate" ? b.entity : b.kind === "quota" ? b.entityQuota : { entity: b.entity, unit: b.unit };
  if (aEntity.entity != bEntity.entity) {
    throw `Mismatch entity ${aEntity.entity}, ${bEntity.entity}`;
  }
  const aAgent = a.kind === "delta" ? [a.agent.name] : a.agent;
  const bAgent = b.kind === "delta" ? [b.agent.name] : b.agent;
  return {
    kind: "comp",
    agentB: complementSingleAgent2(normalizeToAgent2(bAgent), [aAgent]),
    agentA: complementSingleAgent2(normalizeToAgent2(aAgent), [bAgent]),
    quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity - b.quantity : wrapToQuantity2(`a.quantity - b.quantity`, { a, b }),
    ...aEntity
  };
}
function inferToCompareRule2(a, b) {
  const result = toCompareRule2(a, b);
  return {
    name: toCompareRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Porovnej ${result.agentA} a ${result.agentB}. O kolik?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} - ${formatNumber2(b.quantity)}`, result: formatNumber2(a.quantity - b.quantity), ok: true },
      { tex: `${formatNumber2(b.quantity)} - ${formatNumber2(a.quantity)}`, result: formatNumber2(b.quantity - a.quantity), ok: false }
    ] : []
  };
}
function toDeltaRule2(a, b, last2) {
  if (a.entity != b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  return {
    kind: "delta",
    agent: { name: last2.agent?.name ?? singleAgent2(b.agent), nameBefore: singleAgent2(a.agent), nameAfter: singleAgent2(b.agent) },
    quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? b.quantity - a.quantity : wrapToQuantity2(`b.quantity - a.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function inferToDeltaRule2(a, b, last2) {
  const result = toDeltaRule2(a, b, last2);
  return {
    name: toDeltaRule2.name,
    inputParameters: extractKinds2(a, b, last2),
    question: `Zm\u011Bna stavu ${a.agent} => ${b.agent}. O kolik?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} - ${formatNumber2(b.quantity)}`, result: formatNumber2(a.quantity - b.quantity), ok: false },
      { tex: `${formatNumber2(b.quantity)} - ${formatNumber2(a.quantity)}`, result: formatNumber2(b.quantity - a.quantity), ok: true }
    ] : []
  };
}
function convertCompareToDeltaEx2(a, b) {
  const { name, nameBefore, nameAfter } = b.agent;
  return { kind: "delta", agent: { name, nameBefore: nameBefore ?? a.agentA, nameAfter: nameAfter ?? a.agentB }, quantity: a.quantity, entity: a.entity, unit: a.unit };
}
function inferConvertCompareToDeltaRule2(a, b) {
  const result = convertCompareToDeltaEx2(a, b);
  return {
    name: toDeltaRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Vypo\u010Dti zm\u011Bnu stavu ${a.agentA} => ${a.agentB}. O kolik?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) ? [] : []
  };
}
function convertDeltaToCompareEx2(a, b) {
  const { agentA, agentB, entity, unit } = b;
  return { kind: "comp", agentA, agentB, quantity: a.quantity, entity, unit };
}
function inferConvertDeltaToCompareRule2(a, b) {
  const result = convertDeltaToCompareEx2(a, b);
  return {
    name: toDeltaRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Porovnej ${b.agentA} => ${b.agentB}. O kolik?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) ? [] : []
  };
}
function pythagorasRule2(a, b, last2) {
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
  if (equalAgent2(a.agent, last2.longest) || equalAgent2(b.agent, last2.longest)) {
    const longest = equalAgent2(a.agent, last2.longest) ? a : b;
    const otherSite = equalAgent2(a.agent, last2.longest) ? b : a;
    return {
      ...temp,
      quantity: isNumber2(longest.quantity) && isNumber2(otherSite.quantity) ? Math.sqrt(Math.pow(longest.quantity, 2) - Math.pow(otherSite.quantity, 2)) : wrapToQuantity2(`sqrt(longest.quantity^2 - otherSite.quantity^2)`, { longest, otherSite }),
      agent: equalAgent2(last2.sites[1], otherSite.agent) ? [last2.sites[0]] : [last2.sites[1]]
    };
  } else {
    return {
      ...temp,
      quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? Math.sqrt(Math.pow(a.quantity, 2) + Math.pow(b.quantity, 2)) : wrapToQuantity2(`sqrt (a.quantity^2 + b.quantity^2)`, { a, b }),
      agent: [last2.longest]
    };
  }
}
function inferPythagorasRule2(a, b, last2) {
  const result = pythagorasRule2(a, b, last2);
  const longest = equalAgent2(a.agent, last2.longest) ? a : b;
  const otherSite = equalAgent2(a.agent, last2.longest) ? b : a;
  return {
    name: pythagorasRule2.name,
    inputParameters: extractKinds2(a, b, last2),
    question: `Vypo\u010D\xEDtej stranu ${result.agent} dle Pythagorovi v\u011Bty?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(longest.quantity) && isNumber2(otherSite.quantity) && isNumber2(result.quantity) ? [
      { tex: `\\sqrt{${formatNumber2(longest.quantity)}^2 - ${formatNumber2(otherSite.quantity)}^2}`, result: formatNumber2(result.quantity), ok: equalAgent2(a.agent, last2.longest) || equalAgent2(b.agent, last2.longest) },
      { tex: `\\sqrt{${formatNumber2(a.quantity)}^2 + ${formatNumber2(b.quantity)}^2}`, result: formatNumber2(result.quantity), ok: !(equalAgent2(a.agent, last2.longest) || equalAgent2(b.agent, last2.longest)) }
    ] : []
  };
}
function alligationRule2(items, last2) {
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
  if (!areNumbers2(nums.map((d) => d.quantity))) {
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
    parts: [singleAgent2(nums[0].agent), singleAgent2(nums[2].agent)]
  };
}
function inferAlligationRule2(items, last2) {
  const result = alligationRule2(items, last2);
  const [min2, avarage, max2] = items.map((d) => d.quantity).sort((f, s) => f - s);
  return {
    name: alligationRule2.name,
    inputParameters: extractKinds2(...items, last2),
    question: `Vypo\u010D\xEDtej ${result.whole} mezi ${result.parts.join(" a ")} vyv\xE1\u017Een\xEDm v\u016F\u010Di pr\u016Fm\u011Bru?`,
    result,
    options: areNumbers2(result.ratios) ? [] : []
  };
}
function triangleAngleRule2(a, b, last2) {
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
    quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? 180 - (a.quantity + b.quantity) : wrapToQuantity2(`180 - (a.quantity + b.quantity)`, { a, b }),
    agent: normalizeToAgent2(last2.agent)
  };
}
function inferTriangleAngleRule2(a, b, last2) {
  const result = triangleAngleRule2(a, b, last2);
  return {
    name: triangleAngleRule2.name,
    inputParameters: extractKinds2(a, b, last2),
    question: `Vypo\u010D\xEDtej ${result.agent} dle pravidla sou\u010Dtu vnit\u0159n\xEDch \xFAhl\u016F v troj\xFAheln\xEDku?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `180 - (${formatNumber2(a.quantity)} + ${formatNumber2(b.quantity)})`, result: formatNumber2(result.quantity), ok: true }
    ] : []
  };
}
function convertPercentRule2(a) {
  return {
    ...a,
    asPercent: !!!a.asPercent
  };
}
function inferConvertPercentRule2(a) {
  const result = convertPercentRule2(a);
  return {
    name: convertPercentRule2.name,
    inputParameters: extractKinds2(a),
    question: a.asPercent ? `P\u0159eve\u010F procenta na n\xE1sobek` : `P\u0159eve\u010F n\xE1sobek na procenta`,
    result,
    options: isNumber2(a.ratio) && isNumber2(result.ratio) ? [
      { tex: `${formatRatio2(a.ratio, a.asPercent)} / 100`, result: formatRatio2(result.ratio, result.asPercent), ok: a.asPercent },
      { tex: `${formatRatio2(a.ratio, a.asPercent)} * 100`, result: formatRatio2(result.ratio, result.asPercent), ok: !a.asPercent }
    ] : []
  };
}
function toRatioCompareRule2(a, b, ctor) {
  if (equalAgent2(b.agent, a.agent) && b.entity != a.entity && a.kind === "cont" && b.kind === "cont") {
    b = toGenerAgent2(b);
    a = toGenerAgent2(a);
  }
  if (!isSameEntity2(a.entity, b.entity)) {
    throw `Mismatch entity ${JSON.stringify(b.entity)}, ${JSON.stringify(a.entity)}`;
  }
  const [bAgent, aAgent] = arrayDiffs2(b.agent, a.agent);
  return {
    kind: "comp-ratio",
    agentB: singleAgent2(bAgent),
    agentA: singleAgent2(aAgent),
    ratio: isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity / b.quantity : wrapToRatio2(`a.quantity / b.quantity`, { a, b }),
    ...ctor.asPercent && { asPercent: true }
  };
}
function inferToRatioCompareRule2(a, b, ctor) {
  const result = toRatioCompareRule2(a, b, ctor);
  if (isNumber2(result.ratio) && isNumber2(a.quantity) && isNumber2(b.quantity)) {
    const between = result.ratio > 1 / 2 && result.ratio < 2;
    return {
      name: toRatioCompareRule2.name,
      inputParameters: extractKinds2(a, b, ctor),
      question: `Porovnej ${result.agentA} a ${result.agentB}.${between ? `O kolik z ${result.agentB}?` : `Kolikr\xE1t ${result.ratio < 1 ? "men\u0161\xED" : "v\u011Bt\u0161\xED"}?`}`,
      result,
      options: between ? [
        { tex: `(${formatNumber2(a.quantity)} - ${formatNumber2(b.quantity)}) / ${formatNumber2(b.quantity)}`, result: formatRatio2((a.quantity - b.quantity) / b.quantity), ok: result.ratio > 1 },
        { tex: `(${formatNumber2(b.quantity)} - ${formatNumber2(a.quantity)}) / ${formatNumber2(b.quantity)}`, result: formatRatio2((b.quantity - a.quantity) / b.quantity), ok: result.ratio <= 1 }
      ] : [
        { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(b.quantity)}`, result: formatRatio2(a.quantity / b.quantity), ok: result.ratio >= 1 },
        { tex: `${formatNumber2(b.quantity)} / ${formatNumber2(a.quantity)}`, result: formatRatio2(b.quantity / a.quantity), ok: result.ratio < 1 }
      ]
    };
  } else {
    return resultAsQuestion2(result, { name: toRatioCompareRule2.name, inputParameters: extractKinds2(a, b, ctor) });
  }
}
function compareToRateRule2(a, b, last2) {
  return {
    kind: "rate",
    agent: last2?.agent ?? [a.agentA],
    quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? abs2(a.quantity) / abs2(b.quantity) : wrapToQuantity2(`abs(a.quantity) / abs(b.quantity)`, { a, b }),
    entity: { entity: a.entity, unit: a.unit },
    entityBase: { entity: b.entity, unit: b.unit },
    baseQuantity: 1
  };
}
function inferCompareToRateRule2(a, b, last2) {
  const result = compareToRateRule2(a, b, last2);
  return {
    name: compareToRateRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Rozd\u011Bl ${formatEntity2({ entity: a.entity })} rovnom\u011Brn\u011B na ${formatEntity2({ entity: b.entity })}`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(abs2(a.quantity))} / ${formatNumber2(abs2(b.quantity))}`, result: formatNumber2(result.quantity), ok: true },
      { tex: `${formatNumber2(abs2(b.quantity))} / ${formatNumber2(abs2(a.quantity))}`, result: formatNumber2(abs2(b.quantity) / abs2(a.quantity)), ok: false }
    ] : []
  };
}
function toCompareDiffRule2(a, b, c) {
  if (a.entity !== b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  return {
    kind: "comp-diff",
    minuend: a.agent,
    subtrahend: b.agent,
    difference: c.difference,
    quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity - b.quantity : wrapToQuantity2(`a.quantity - b.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function inferToCompareDiffRule2(a, b, c) {
  const result = toCompareDiffRule2(a, b, c);
  return {
    name: toCompareDiffRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `${computeQuestion2(result.quantity)} rozd\xEDl mezi ${a.quantity} a ${b.quantity}`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} - ${formatNumber2(b.quantity)}`, result: formatNumber2(result.quantity), ok: true },
      { tex: `${formatNumber2(b.quantity)} - ${formatNumber2(a.quantity)}`, result: formatNumber2(b.quantity - a.quantity), ok: false }
    ] : []
  };
}
function toSlideRule2(a, b, last2) {
  if (a.entity !== b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  if (a.unit !== b.unit) {
    throw `Mismatch unit ${a.unit}, ${b.unit}`;
  }
  return {
    kind: "cont",
    agent: normalizeToAgent2(last2.agent ?? a.agent),
    quantity: last2.kind === "slide-invert" ? isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity - b.quantity : wrapToQuantity2(`a.quantity - b.quantity`, { a, b }) : isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity + b.quantity : wrapToQuantity2(`a.quantity + b.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function infetToSlideRule2(a, b, last2) {
  const result = toSlideRule2(a, b, last2);
  return {
    name: toSlideRule2.name,
    inputParameters: extractKinds2(a, b, last2),
    question: `${containerQuestion2(result)}`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} ${last2.kind === "slide-invert" ? "-" : "+"} ${formatNumber2(b.quantity)}`, result: formatNumber2(result.quantity), ok: true },
      { tex: `${formatNumber2(b.quantity)} - ${formatNumber2(a.quantity)}`, result: formatNumber2(b.quantity - a.quantity), ok: false }
    ] : []
  };
}
function toDifferenceRule2(a, b, diff) {
  if (a.entity !== b.entity) {
    throw `Mismatch entity ${a.entity}, ${b.entity}`;
  }
  if (a.unit !== b.unit) {
    throw `Mismatch unit ${a.unit}, ${b.unit}`;
  }
  return {
    kind: "cont",
    agent: [diff.differenceAgent],
    quantity: isNumber2(a.quantity) && isNumber2(b.quantity) ? a.quantity - b.quantity : wrapToQuantity2(`a.quantity - b.quantity`, { a, b }),
    entity: a.entity,
    unit: a.unit
  };
}
function inferToDifferenceRule2(a, b, diff) {
  const result = toDifferenceRule2(a, b, diff);
  return {
    name: toDifferenceRule2.name,
    inputParameters: extractKinds2(a, b, diff),
    question: `${computeQuestion2(result.quantity)} rozd\xEDl mezi ${a.agent} a ${b.agent}`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} - ${formatNumber2(b.quantity)}`, result: formatNumber2(result.quantity), ok: true },
      { tex: `${formatNumber2(b.quantity)} - ${formatNumber2(a.quantity)}`, result: formatNumber2(b.quantity - a.quantity), ok: false }
    ] : []
  };
}
function toDifferenceAsRatioRule2(a, b, diff) {
  const aBase = a.kind === "comp-ratio" ? a.agentB : a.whole;
  const bBase = b.kind === "comp-ratio" ? b.agentB : b.whole;
  if (aBase !== bBase) {
    throw `Mismatch base agents ${aBase}, ${bBase}`;
  }
  return {
    kind: "ratio",
    whole: aBase,
    part: diff.differenceAgent,
    ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? a.ratio - b.ratio : wrapToRatio2(`a.ratio - b.ratio`, { a, b }),
    asPercent: a.asPercent
  };
}
function inferToDifferenceAsRatioRule2(a, b, diff) {
  const result = toDifferenceAsRatioRule2(a, b, diff);
  const aPart = a.kind === "comp-ratio" ? a.agentA : a.part;
  const bPart = b.kind === "comp-ratio" ? b.agentA : b.part;
  return {
    name: toDifferenceAsRatioRule2.name,
    inputParameters: extractKinds2(a, b, diff),
    question: `${computeQuestion2(result.ratio)} rozd\xEDl mezi ${aPart} a ${bPart}`,
    result,
    options: isNumber2(a.ratio) && isNumber2(b.ratio) && isNumber2(result.ratio) ? [
      { tex: `${formatRatio2(a.ratio, a.asPercent)} - ${formatRatio2(b.ratio, b.asPercent)}`, result: formatRatio2(result.ratio, result.asPercent), ok: true },
      { tex: `${formatRatio2(b.ratio, b.asPercent)} - ${formatRatio2(a.ratio, a.asPercent)}`, result: formatRatio2(result.ratio, result.asPercent), ok: false }
    ] : []
  };
}
function transitiveRatioRule2(a, b) {
  if (!(a.whole === b.part || b.whole === a.part)) {
    throw `Mismatch agents ${a.whole} -> ${b.part} or  ${b.whole} -> ${a.part}`;
  }
  const firstWhole = a.whole === b.part;
  return {
    kind: "ratio",
    whole: firstWhole ? b.whole : a.whole,
    part: firstWhole ? a.part : b.part,
    ratio: isNumber2(a.ratio) && isNumber2(b.ratio) ? a.ratio * b.ratio : wrapToRatio2(`a.ratio * b.ratio`, { a, b })
  };
}
function inferTransitiveRatioRule2(a, b) {
  const result = transitiveRatioRule2(a, b);
  return {
    name: transitiveRatioRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `${computeQuestion2(result.ratio)} ${result.part} z ${result.whole}`,
    result,
    options: isNumber2(a.ratio) && isNumber2(b.ratio) && isNumber2(result.ratio) ? [
      { tex: `${formatRatio2(a.ratio)} * ${formatRatio2(b.ratio)}`, result: formatRatio2(result.ratio), ok: true },
      { tex: `${formatRatio2(b.ratio)} / ${formatRatio2(a.ratio)}`, result: formatRatio2(b.ratio / a.ratio), ok: false }
    ] : []
  };
}
function toRateRule2(a, b, rate) {
  if (!equalAgent2(a.agent, b.agent)) {
    throw `Mismatch angent ${a.agent}, ${b.agent}`;
  }
  const baseQuantity = rate?.baseQuantity ?? 1;
  const entity = a.kind === "rate" ? a.entity : toEntity2(a);
  return {
    kind: "rate",
    agent: rate.agent ?? a.agent,
    quantity: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(baseQuantity) ? baseQuantity === 1 ? a.quantity / b.quantity * baseQuantity : a.quantity / b.quantity * baseQuantity : isNumber2(baseQuantity) && baseQuantity === 1 ? wrapToQuantity2(`a.quantity / b.quantity`, { a, b }) : wrapToQuantity2(`a.quantity / b.quantity * rate.baseQuantity`, { a, b, rate }),
    entity,
    entityBase: {
      entity: b.kind === "quota" ? b.entityQuota.entity : b.kind === "rate" ? b.entity.entity : b.entity,
      unit: b.kind === "quota" ? b.entityQuota.unit : b.kind === "rate" ? b.entity.unit : b.unit
    },
    baseQuantity: rate?.baseQuantity ?? 1
  };
}
function inferToRateRule2(a, b, rate) {
  const result = toRateRule2(a, b, rate);
  if (isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.baseQuantity) && isNumber2(result.quantity)) {
    return {
      name: toRateRule2.name,
      inputParameters: extractKinds2(a, b, rate),
      question: `Rozd\u011Bl ${formatNumber2(a.quantity)} ${formatEntity2(a.kind === "rate" ? a.entity : toEntity2(a))} rovnom\u011Brn\u011B ${formatNumber2(b.quantity)} kr\xE1t${result.baseQuantity !== 1 ? ` po ${formatNumber2(result.baseQuantity)} ${formatEntity2(b.kind === "cont" ? toEntity2(b) : b.kind === "rate" ? b.entity : b.entityQuota)}` : ""}`,
      result,
      options: [
        { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(b.quantity)}`, result: formatNumber2(result.quantity), ok: rate.baseQuantity === 1 },
        { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(b.quantity)} * ${formatNumber2(result.baseQuantity)}`, result: formatNumber2(result.quantity), ok: rate.baseQuantity !== 1 },
        { tex: `${formatNumber2(b.quantity)} / ${formatNumber2(a.quantity)}`, result: formatNumber2(b.quantity / a.quantity), ok: false }
      ]
    };
  } else {
    return resultAsQuestion2(result, { name: toRateRule2.name, inputParameters: extractKinds2(a, b, rate) });
  }
}
function solveEquationRule2(a, b, last2) {
  return {
    kind: "cont",
    agent: [last2.agent],
    quantity: last2.kind === "quadratic-equation" ? helpers2.solveQuadraticEquation(a.quantity, b.quantity, last2.variable)[1] : helpers2.solveLinearEquation(a.quantity, b.quantity, last2.variable),
    ...last2.entity
  };
}
function inferSolveEquationRule2(a, b, last2) {
  const result = solveEquationRule2(a, b, last2);
  return {
    name: solveEquationRule2.name,
    inputParameters: extractKinds2(a, b, last2),
    question: `Vy\u0159e\u0161 rovnici ${a.agent} = ${b.agent} pro nezn\xE1mou ${last2.variable}.`,
    result,
    options: []
  };
}
function toRatiosRule2(parts, last2) {
  const ratios = parts.map((d) => d.quantity);
  const agents = parts.map((d) => d.agent);
  return {
    kind: "ratios",
    parts: agents.map((d, i) => complementSingleAgent2(d, agents)),
    ratios: last2.useBase ? ratiosToBaseForm2(ratios) : ratios,
    whole: last2.whole
  };
}
function inferToRatiosRule2(parts, last2) {
  const result = toRatiosRule2(parts, last2);
  return {
    name: toRatiosRule2.name,
    inputParameters: extractKinds2(...parts, last2),
    question: `Vyj\xE1d\u0159i pom\u011Brem mezi ${result.parts.join(":")}?`,
    result,
    options: areNumbers2(result.ratios) ? [] : []
  };
}
function transitiveRateRule2(a, b, newAgent) {
  if (isSameEntity2(a.entity, b.entityBase)) {
    return {
      kind: "rate",
      agent: newAgent,
      quantity: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(b.baseQuantity) ? a.quantity * (b.quantity / b.baseQuantity) : wrapToQuantity2(`a.quantity * (b.quantity/b.baseQuantity)`, { a, b }),
      entity: b.entity,
      entityBase: a.entityBase,
      baseQuantity: a.baseQuantity
    };
  } else if (isSameEntity2(b.entity, a.entityBase)) {
    return {
      kind: "rate",
      agent: newAgent,
      quantity: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(b.baseQuantity) ? a.quantity * (b.quantity / b.baseQuantity) : wrapToQuantity2(`a.quantity * (b.quantity/b.baseQuantity)`, { a, b }),
      entity: b.entity,
      entityBase: a.entityBase,
      baseQuantity: a.baseQuantity
    };
  } else if (isSameEntity2(b.entity, a.entity)) {
    return {
      kind: "rate",
      agent: newAgent ?? a.agent ?? b.agent,
      quantity: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(b.baseQuantity) ? a.quantity / b.quantity * b.baseQuantity : wrapToQuantity2(`(a.quantity / b.quantity) * b.baseQuantity`, { a, b }),
      entity: b.entityBase,
      entityBase: a.entityBase,
      baseQuantity: a.baseQuantity
    };
  } else {
    throw `transitive rate uncompatible entities ${formatEntity2(a.entity)} per ${formatEntity2(a.entityBase)} to  ${formatEntity2(b.entity)} per ${formatEntity2(b.entityBase)}`;
  }
}
function inferTrasitiveRateRule2(a, b, last2) {
  const result = transitiveRateRule2(a, b, last2.agent);
  return {
    name: transitiveRateRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Vypo\u010Dti ${last2.agent} ${formatEntity2(result.entity)} per ${formatEntity2(result.entityBase)}?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(b.quantity) && isNumber2(result.quantity) && isNumber2(b.baseQuantity) ? [
      { tex: `${formatNumber2(a.quantity)} * ${formatNumber2(b.quantity)}`, result: formatNumber2(result.quantity), ok: isSameEntity2(a.entity, b.entityBase) },
      { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(b.quantity)}`, result: formatNumber2(result.quantity), ok: false },
      { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(b.quantity)} * ${formatNumber2(b.baseQuantity)}`, result: formatNumber2(result.quantity), ok: isSameEntity2(b.entity, a.entity) }
    ] : []
  };
}
function createContextToQuantityRule2(quantities, variables) {
  const context = quantities.reduce((out, d, i) => {
    out[variables[i]] = d;
    return out;
  }, {});
  return context;
}
function evalToQuantityRule2(a, b) {
  const quantities = a.map((d) => d.quantity);
  const variables = extractDistinctWords2(b.expression);
  const context = createContextToQuantityRule2(quantities, variables);
  return {
    ...b.predicate,
    quantity: areNumbers2(quantities) ? helpers2.evalExpression(b.expression, context) : wrapToQuantity2(`${b.expression}`, variables.reduce((out, d, i) => {
      out[d] = a[i];
      return out;
    }, {}))
  };
}
var preservedWords2 = ["sqrt", "closeTo"];
function extractDistinctWords2(str) {
  const matches = str.match(/[a-zA-Z]+/g) || [];
  return [...new Set(matches)].filter((d) => !preservedWords2.includes(d));
}
function inferEvalToQuantityRule2(a, b) {
  const result = evalToQuantityRule2(a, b);
  return {
    name: evalToQuantityRule2.name,
    inputParameters: extractKinds2(...a, b),
    question: `Vypo\u010Dti v\xFDraz ${b.expression}?`,
    result,
    options: isNumber2(result.quantity) ? [
      { tex: replaceSqrt2(helpers2.substituteContext(b.expression, createContextToQuantityRule2(a.map((d) => d.quantity), extractDistinctWords2(b.expression))).toString()), result: formatNumber2(result.quantity), ok: true },
      ...a.length > 1 ? [{ tex: replaceSqrt2(helpers2.substituteContext(b.expression, createContextToQuantityRule2(a.map((d) => d.quantity).reverse(), extractDistinctWords2(b.expression))).toString()), result: formatNumber2(result.quantity), ok: false }] : []
    ] : []
  };
}
function simplifyExprRuleAsRatio2(a, b) {
  if (isNumber2(a.ratio)) {
    throw `simplifyExpr does not support quantity types`;
  }
  return {
    ...a,
    ratio: helpers2.evalExpression(a.ratio, b.context)
  };
}
function simplifyExprRuleAsQuantity2(a, b) {
  if (isNumber2(a.quantity)) {
    throw `simplifyExpr does not support quantity types`;
  }
  return {
    ...a,
    quantity: helpers2.evalExpression(a.quantity, b.context)
  };
}
function inferSimplifyExprRule2(a, b) {
  const result = isQuantityPredicate2(a) ? simplifyExprRuleAsQuantity2(a, b) : simplifyExprRuleAsRatio2(a, b);
  return {
    name: "simplifyExprRule",
    inputParameters: extractKinds2(a, b),
    question: `Zjednodu\u0161 v\xFDraz dosazen\xEDm ${JSON.stringify(b.context)} ?`,
    result,
    options: []
  };
}
function evalQuotaRemainderExprRule2(a, b) {
  if (!isNumber2(a.restQuantity)) {
    throw `evalQuotaRemainderExprRule does not support quantity types`;
  }
  const matched = helpers2.evalExpression(b.expression, a.restQuantity);
  return {
    kind: "eval-option",
    expression: b.expression,
    expressionNice: convertToExpression2(b.expectedValue, b.compareTo === "closeTo" ? "equal" : b.compareTo, { ...b.expectedValueOptions, asPercent: false }),
    value: b.optionValue != null ? matched ? b.optionValue : null : matched
  };
}
function inferEvalQuotaRemainderExprRule2(a, b) {
  const result = evalQuotaRemainderExprRule2(a, b);
  return {
    name: evalQuotaRemainderExprRule2.name,
    inputParameters: extractKinds2(a, b),
    question: b.optionValue != null ? `Vyhodno\u0165 volbu [${b.optionValue}]?` : `Vyhodno\u0165 pravdivost ${b.expressionNice}?`,
    result,
    options: []
  };
}
function evalToOptionRule2(a, b) {
  let valueToEval = a.quantity ?? a.ratio;
  if (isExpressionNode2(valueToEval)) {
    valueToEval = helpers2.evalNodeToNumber(valueToEval);
  }
  if (!isNumber2(valueToEval) || isNaN(valueToEval)) {
    throw `evalToOptionRule does not support non quantity types. ${JSON.stringify(a)}`;
  }
  if (a.kind == "comp-ratio" && (b.expectedValueOptions.asRelative || valueToEval > 1 / 2 && valueToEval < 2)) {
    valueToEval = valueToEval > 1 ? valueToEval - 1 : 1 - valueToEval;
  }
  const matched = helpers2.evalExpression(b.expression, valueToEval);
  return {
    kind: "eval-option",
    expression: b.expression,
    expressionNice: convertToExpression2(b.expectedValue, b.compareTo === "closeTo" ? "equal" : b.compareTo, { ...b.expectedValueOptions, asPercent: false }),
    value: b.optionValue != null ? matched ? b.optionValue : null : matched
  };
}
function inferEvalToOptionRule2(a, b) {
  const result = evalToOptionRule2(a, b);
  return {
    name: evalToOptionRule2.name,
    inputParameters: extractKinds2(a, b),
    question: b.optionValue != null ? `Vyhodno\u0165 volbu [${b.optionValue}]?` : `Vyhodno\u0165 pravdivost ${b.expressionNice}?`,
    result,
    options: []
  };
}
function partToPartRule2(a, partToPartRatio, nth) {
  const aEntity = a.kind == "quota" ? { entity: a.agent } : toEntity2(a.entity);
  if (!(partToPartRatio.whole != null && matchAgent2(partToPartRatio.whole, a) || partToPartRatio.parts.some((d) => matchAgent2(d, a)))) {
    throw `Mismatch agent ${[a.agent, aEntity].join()} any of ${[partToPartRatio.whole].concat(partToPartRatio.parts).join()} (partToPartRule)`;
  }
  const sourcePartIndex = partToPartRatio.parts.findIndex((d) => matchAgent2(d, a));
  const targetPartIndex = nth != null ? partToPartRatio.parts.findIndex((d) => d === nth.agent) : matchAgent2(partToPartRatio[0], a) ? 0 : partToPartRatio.parts.length - 1;
  const matchedWhole = matchAgent2(partToPartRatio.whole, a);
  const agent = (matchedWhole || nth != null) && targetPartIndex != -1 ? [partToPartRatio.parts[targetPartIndex]] : [partToPartRatio.whole];
  const quantity = matchedWhole ? areNumbers2(partToPartRatio.ratios) && isNumber2(a.quantity) ? a.quantity / partToPartRatio.ratios.reduce((out, d) => out += d, 0) * partToPartRatio.ratios[targetPartIndex] : wrapToQuantity2(`a.quantity / (${partToPartRatio.ratios.map((d, i) => `b.ratios[${i}]`).join(" + ")}) * b.ratios[${targetPartIndex}]`, { a, b: partToPartRatio }) : areNumbers2(partToPartRatio.ratios) && isNumber2(a.quantity) ? a.quantity / partToPartRatio.ratios[sourcePartIndex] * (nth != null ? partToPartRatio.ratios[targetPartIndex] : partToPartRatio.ratios.reduce((out, d) => out += d, 0)) : nth != null ? wrapToQuantity2(`a.quantity / b.ratios[${sourcePartIndex}] * b.ratios[${targetPartIndex}]`, { a, b: partToPartRatio }) : wrapToQuantity2(`a.quantity / b.ratios[${sourcePartIndex}] * (${partToPartRatio.ratios.map((d, i) => `b.ratios[${i}]`).join(" + ")})`, { a, b: partToPartRatio });
  return a.kind === "quota" ? {
    kind: "cont",
    agent,
    quantity,
    entity: joinAgent2(aEntity.entity)
  } : {
    ...a,
    agent,
    quantity
  };
}
function inferPartToPartRule2(a, partToPartRatio, nth) {
  const result = partToPartRule2(a, partToPartRatio, nth);
  const matchedWhole = matchAgent2(partToPartRatio.whole, a);
  let sourcePartIndex = partToPartRatio.parts.findIndex((d) => matchAgent2(d, a));
  const targetPartIndex = nth != null ? partToPartRatio.parts.findIndex((d) => d === nth.agent) : matchAgent2(partToPartRatio[0], a) ? 0 : partToPartRatio.parts.length - 1;
  if (sourcePartIndex == -1) sourcePartIndex = 0;
  const partsSum = `(${partToPartRatio.ratios.join(" + ")})`;
  return {
    name: partToPartRule2.name,
    inputParameters: extractKinds2(a, partToPartRatio, nth),
    question: result.kind === "rate" ? `${computeQuestion2(result.quantity)} ${result.agent}` : containerQuestion2(result),
    result,
    options: areNumbers2(partToPartRatio.ratios) && isNumber2(a.quantity) && isNumber2(result.quantity) ? [
      { tex: `${formatNumber2(a.quantity)} / ${partsSum} * ${formatNumber2(partToPartRatio.ratios[targetPartIndex])}`, result: formatNumber2(result.quantity), ok: matchedWhole },
      { tex: `${formatNumber2(a.quantity)} / ${formatNumber2(partToPartRatio.ratios[sourcePartIndex])} * ${nth != null ? partToPartRatio.ratios[targetPartIndex] : partsSum}`, result: formatNumber2(result.quantity), ok: !matchedWhole }
    ] : []
  };
}
function computeBalancedPartition2(n, k, i) {
  if (i < 0 || i >= k) {
    throw new Error("Index out of range");
  }
  const q = Math.floor(n / k);
  const r = n % k;
  return i < r ? q + 1 : q;
}
function balancedPartitionRule2(a, balanced, nth) {
  if (!isNumber2(a.quantity)) {
    throw "balancedPartitionRule is not supported by non quantity types";
  }
  const index = nth?.agent != null ? balanced.parts.findIndex((d) => d === nth.agent) : balanced.parts.length - 1;
  if (index === -1) {
    throw `No part found ${nth?.agent ?? balanced.parts.length} - ${balanced.parts.join(",")}`;
  }
  const agent = balanced.parts[index];
  return {
    kind: "cont",
    agent: normalizeToAgent2(balanced.entity != null ? a.agent : agent),
    entity: balanced.entity != null ? balanced.entity.entity : a.entity,
    unit: balanced.entity != null ? balanced.entity.unit : a.unit,
    quantity: computeBalancedPartition2(a.quantity, balanced.parts.length, index)
  };
}
function inferBalancedPartitionRule2(a, balanced, nth) {
  if (!isNumber2(a.quantity)) {
    throw "balancedPartitionRule is not supported by non quantity types";
  }
  const result = balancedPartitionRule2(a, balanced, nth);
  return {
    name: balancedPartitionRule2.name,
    inputParameters: extractKinds2(a, balanced, nth),
    question: containerQuestion2(result),
    result,
    options: isNumber2(a.quantity) && isNumber2(result.quantity) ? [] : []
  };
}
function inferToScaleRule2(target, factor, last2) {
  const inverse = last2.kind === "scale-invert";
  const quantity = isNumber2(target.quantity) && isNumber2(factor.quantity) ? inverse ? target.quantity * 1 / factor.quantity : target.quantity * factor.quantity : inverse ? wrapToQuantity2("target.quantity * 1 / factor.quantity", { target, factor }) : wrapToQuantity2("target.quantity * factor.quantity", { target, factor });
  const result = {
    ...target,
    agent: normalizeToAgent2(last2.agent ?? target.agent),
    quantity
  };
  const moreOrLess = (quantity2) => inverse ? quantity2 <= 1 : quantity2 > 1;
  return {
    name: "scaleRule",
    inputParameters: extractKinds2(target, factor, last2),
    question: isNumber2(factor.quantity) ? `${moreOrLess(factor.quantity) ? "Zv\u011Bt\u0161i" : "Zmen\u0161i"} ${factor.quantity} kr\xE1t ${target.agent}.` : `${computeQuestion2(result.quantity)}`,
    result,
    options: isNumber2(target.quantity) && isNumber2(factor.quantity) && isNumber2(result.quantity) ? [
      {
        tex: inverse ? `${formatNumber2(target.quantity)} / ${formatNumber2(factor.quantity)}` : `${formatNumber2(target.quantity)} * ${formatNumber2(factor.quantity)}`,
        result: formatNumber2(result.quantity),
        ok: true
      }
    ] : []
  };
}
function mapRationsByFactorRule2(multi, quantity) {
  if (!areNumbers2(multi.ratios)) {
    throw "ratios are not supported by non quantity types";
  }
  return { ...multi, ratios: multi.ratios.map((d) => d * quantity) };
}
function inferMapRatiosByFactorRule2(multi, factor, inverse) {
  if (!areNumbers2(multi.ratios) || !isNumber2(factor.quantity)) {
    throw "ratios are not supported by non quantity types";
  }
  const quantity = inverse ? 1 / factor.quantity : factor.quantity;
  const result = mapRationsByFactorRule2(multi, quantity);
  return {
    name: mapRationsByFactorRule2.name,
    inputParameters: extractKinds2(multi, factor),
    question: `${quantity > 1 ? "Rozn\xE1sob " : "Zkra\u0165 "} pom\u011Br \u010D\xEDslem ${quantity > 1 ? formatNumber2(quantity) : formatNumber2(1 / quantity)}`,
    result,
    options: []
  };
}
function nthPartFactorByRule2(multi, factor, nthPart) {
  if (!areNumbers2(multi.ratios) || !isNumber2(factor)) {
    throw "ratios are not supported by non quantity types";
  }
  if (factor < 1) {
    throw `Ratios can be only extended by positive quantity ${factor}.`;
  }
  const partIndex = multi.parts.indexOf(nthPart.agent);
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
function inferNthPartFactorByRule2(multi, factor, nthPart) {
  if (!areNumbers2(multi.ratios) || !isNumber2(factor.quantity)) {
    throw "ratios are not supported by non quantity types";
  }
  const result = nthPartFactorByRule2(multi, factor.quantity, nthPart);
  return {
    name: nthPartFactorByRule2.name,
    inputParameters: extractKinds2(multi, factor, nthPart),
    question: `Roz\u0161\xED\u0159it pom\u011Br o ${nthPart.agent} ${formatNumber2(factor.quantity)} kr\xE1t ${formatEntity2(factor.kind === "rate" ? factor.entity : factor)}`,
    result,
    options: []
  };
}
function nthPartScaleByRule2(multi, factor, nthPart) {
  if (!areNumbers2(multi.ratios) || !isNumber2(factor)) {
    throw "ratios are not supported by non quantity types";
  }
  if (factor < 1) {
    throw `Ratios can be only extended by positive quantity ${factor}.`;
  }
  const partIndex = multi.parts.indexOf(nthPart.agent);
  const multiplePartByFactor = (arr) => arr.map((d, i) => i === partIndex ? d * factor : d);
  return {
    kind: "ratios",
    whole: multi.whole,
    parts: multi.parts,
    ratios: multiplePartByFactor(multi.ratios)
  };
}
function inferNthPartScaleByRule2(multi, factor, nthPart) {
  if (!areNumbers2(multi.ratios) || !isNumber2(factor.quantity)) {
    throw "ratios are not supported by non quantity types";
  }
  const result = nthPartScaleByRule2(multi, factor.quantity, nthPart);
  return {
    name: nthPartScaleByRule2.name,
    inputParameters: extractKinds2(multi, factor, nthPart),
    question: `Roz\u0161\xED\u0159it pom\u011Br o ${nthPart.agent} ${formatNumber2(factor.quantity)} kr\xE1t ${formatEntity2(factor.kind === "rate" ? factor.entity : factor)}`,
    result,
    options: []
  };
}
function matchAgent2(d, a) {
  return Array.isArray(a.agent) ? a.agent.includes(d) : d == a.agent;
}
function partEqualRule2(compare, total, nthPart) {
  const isFirst = nthPart != null && equalAgent2(compare.agentA, nthPart);
  if (isNumber2(compare.quantity) && (isFirst && compare.quantity > 0 || !isFirst && compare.quantity < 0)) {
    throw "PartEqualRule supports only computing smaller agent from comparison";
  }
  const agent = isFirst ? compare.agentA : compare.agentB;
  return {
    kind: "cont",
    agent: normalizeToAgent2(agent),
    quantity: isNumber2(compare.quantity) && isNumber2(total.quantity) ? (total.quantity - abs2(compare.quantity)) / 2 : wrapToQuantity2(`(b.quantity - abs(diff.quantity))/2`, { diff: compare, b: total }),
    entity: total.entity
  };
}
function inferPartEqualRule2(diff, b, nthPart) {
  const result = partEqualRule2(diff, b, nthPart);
  return {
    name: partEqualRule2.name,
    inputParameters: extractKinds2(diff, b),
    question: `${computeQuestion2(result.quantity)} ${result.agent}${formatEntity2(toEntity2(result.entity))}?`,
    result,
    options: isNumber2(b.quantity) && isNumber2(diff.quantity) && isNumber2(result.quantity) ? [
      { tex: `(${formatNumber2(b.quantity)} - ${formatNumber2(diff.quantity)}) / 2`, result: formatNumber2(result.quantity), ok: true },
      { tex: `(${formatNumber2(b.quantity)} - ${formatNumber2(abs2(diff.quantity))}) / 2 + ${formatNumber2(abs2(diff.quantity))})`, result: formatNumber2(result.quantity), ok: false }
    ] : []
  };
}
function nthTermRule2(a, b) {
  if (!isNumber2(a.quantity)) {
    throw "nthTermRule are not supported by non quantity types";
  }
  const [first, second] = b.type.sequence;
  return {
    kind: "cont",
    agent: a.agent,
    entity: b.entity,
    quantity: b.type.kind === "arithmetic" ? first + (a.quantity - 1) * b.type.commonDifference : b.type.kind === "quadratic" ? nthQuadraticElementFromDifference2(first, second, b.type.secondDifference, a.quantity) : b.type.kind === "geometric" ? first * Math.pow(b.type.commonRatio, a.quantity - 1) : NaN
  };
}
function nthTermExpressionRule2(a, b) {
  if (!isNumber2(a.quantity)) {
    throw "nthTermExpressionRule are not supported by non quantity types";
  }
  return evalToQuantityRule2([a], {
    predicate: {
      kind: "cont",
      agent: a.agent,
      entity: b.entity
    },
    expression: b.nthTerm
  });
}
function inferNthTermRule2(a, b) {
  const result = b.kind === "pattern" ? nthTermExpressionRule2(a, b) : nthTermRule2(a, b);
  return {
    name: nthTermRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Vypo\u010Dti ${result.entity}?`,
    result,
    options: isNumber2(a.quantity) && isNumber2(result.quantity) && b.kind === "pattern" ? [
      { tex: b.nthTermDescription ?? b.nthTerm, result: formatNumber2(result.quantity), ok: true }
    ] : []
  };
}
function nthPositionRule2(a, b, newEntity = "nth") {
  if (!isNumber2(a.quantity)) {
    throw "nthTermRule are not supported by non quantity types";
  }
  const { kind, sequence } = b.type;
  const [first, second] = sequence;
  return {
    kind: "cont",
    agent: a.agent,
    entity: newEntity,
    quantity: kind === "arithmetic" ? Math.round((a.quantity - first) / b.type.commonDifference) + 1 : kind === "quadratic" ? findPositionInQuadraticSequence2(a.quantity, first, second, b.type.secondDifference) : kind === "geometric" ? Math.round(Math.log(a.quantity / first) / Math.log(b.type.commonRatio)) + 1 : NaN
  };
}
function nthPositionExpressionRuleEx2(a, b, newEntity = "nth") {
  if (!isNumber2(a.quantity)) {
    throw "nthPositionExpressionRuleEx are not supported by non quantity types";
  }
  return evalToQuantityRule2([a], {
    predicate: {
      kind: "cont",
      agent: a.agent,
      entity: newEntity
    },
    expression: b.nthPosition
  });
}
function inferNthPositionRule2(a, b, newEntity = "nth") {
  const result = b.kind === "pattern" ? nthPositionExpressionRuleEx2(a, b, newEntity) : nthPositionRule2(a, b, newEntity);
  return {
    name: nthPositionRule2.name,
    inputParameters: extractKinds2(a, b),
    question: `Vypo\u010Dti pozici ${result.agent} = ${formatEntity2(a)}?`,
    result,
    options: isNumber2(result.quantity) && b.kind === "pattern" ? [
      { tex: b.nthPosition, result: formatNumber2(result.quantity), ok: true }
    ] : []
  };
}
function isQuestion2(value) {
  return value?.result != null;
}
var globalFormatRatioAsLatex2 = true;
function inferenceRule2(...args) {
  if (args.length < 1) {
    return null;
  }
  globalFormatRatioAsLatex2 = true;
  const value = inferenceRuleEx2(...args);
  return isQuestion2(value) ? value.result : value;
}
function inferenceRuleWithQuestion(children, { formatRatioAsLatex } = { formatRatioAsLatex: true }) {
  if (children.length < 1) {
    throw "inferenceRuleWithQuestion requires at least one child";
  }
  const last2 = children[children.length - 1];
  const predicates = children.slice(0, -1);
  globalFormatRatioAsLatex2 = formatRatioAsLatex;
  const result = predicates.length > 1 ? inferenceRuleEx2(...predicates) : null;
  return result == null ? {
    name: predicates.find((d) => d.kind == "common-sense") != null ? "commonSense" : "unknownRule",
    inputParameters: predicates.map((d) => d.kind),
    question: last2.kind === "cont" ? containerQuestion2(last2) : last2.kind === "comp" ? `${computeQuestion2(last2.quantity)} porovn\xE1n\xED ${last2.agentA} a ${last2.agentB}` : last2.kind === "ratio" ? `Vyj\xE1d\u0159i jako pom\u011Br ${last2.part} k ${last2.whole}` : "Co lze vyvodit na z\xE1klad\u011B zadan\xFDch p\u0159edpoklad\u016F?",
    result: last2,
    options: []
  } : result;
}
function inferenceRuleEx2(...args) {
  const [a, b, ...rest] = args;
  const last2 = rest?.length > 0 ? rest[rest.length - 1] : null;
  const kind = last2?.kind;
  if (last2 == null && a.kind == "eval-expr") {
    return inferEvalToQuantityRule2([], a);
  }
  if (["sum-combine", "sum", "product-combine", "product", "gcd", "lcd", "sequence", "tuple", "eval-expr", "eval-formula", "alligation"].includes(last2?.kind)) {
    const arr = [a, b].concat(rest.slice(0, -1));
    if (last2.kind === "sequence") return inferToSequenceRule2(arr);
    if (last2.kind === "gcd") return inferGcdRule2(arr, last2);
    if (last2.kind === "lcd") return inferLcdRule2(arr, last2);
    if (last2.kind === "eval-expr" || last2.kind === "eval-formula") return inferEvalToQuantityRule2(arr, last2);
    if (last2.kind === "tuple") return tupleRule2(arr, last2);
    if (["product-combine", "product"].includes(last2.kind)) return inferProductRule2(arr, last2);
    if (["sum-combine", "sum"].includes(last2.kind)) return inferSumRule2(arr, last2);
    if (last2.kind === "alligation") return inferAlligationRule2(arr, last2);
    return null;
  } else if (last2?.kind === "ratios" && args.length > 3) {
    const arr = [a, b].concat(rest.slice(0, -1));
    if (arr.every((d) => d.kind === "comp-ratio")) return inferConvertRatioCompareToRatiosRule2(arr, last2);
    if (arr.every((d) => d.kind === "cont")) return inferToRatiosRule2(arr, last2);
    return null;
  } else if (a.kind === "eval-option" || b.kind === "eval-option") {
    if (a.kind === "eval-option") {
      return b.kind == "quota" ? inferEvalQuotaRemainderExprRule2(b, a) : inferEvalToOptionRule2(b, a);
    } else if (b.kind === "eval-option") {
      return a.kind == "quota" ? inferEvalQuotaRemainderExprRule2(a, b) : inferEvalToOptionRule2(a, b);
    } else {
      return null;
    }
  } else if (a.kind === "cont" && b.kind == "cont") {
    if (kind === "comp-diff") return inferToCompareDiffRule2(a, b, last2);
    if (kind === "scale" || kind === "scale-invert") return inferToScaleRule2(a, b, last2);
    if (kind === "slide" || kind === "slide-invert") return infetToSlideRule2(a, b, last2);
    if (kind === "diff") return inferToDifferenceRule2(a, b, last2);
    if (kind === "quota") return inferToQuotaRule2(a, b, last2);
    if (kind === "delta") return inferToDeltaRule2(a, b, last2);
    if (kind === "pythagoras") return inferPythagorasRule2(a, b, last2);
    if (kind === "triangle-angle") return inferTriangleAngleRule2(a, b, last2);
    if (kind === "rate") return inferToRateRule2(a, b, last2);
    if (kind === "ratios") return inferToRatiosRule2([a, b], last2);
    if (kind === "comp-ratio") return inferToRatioCompareRule2(a, b, last2);
    if (kind === "ratio") return inferToPartWholeRatio2(a, b, last2);
    if (kind === "linear-equation") return inferSolveEquationRule2(a, b, last2);
    if (kind === "quadratic-equation") return inferSolveEquationRule2(a, b, last2);
    return inferToCompareRule2(a, b);
  } else if (a.kind === "delta" && b.kind == "delta") {
    return inferToCompareRule2(a, b);
  } else if (a.kind === "comp-ratio" && b.kind === "comp-ratio" && kind === "ratios") {
    return inferConvertRatioCompareToRatiosRule2([a, b], last2);
  } else if ((a.kind === "comp-ratio" || a.kind === "cont") && b.kind === "simplify-expr") {
    return inferSimplifyExprRule2(a, b);
  } else if (a.kind === "simplify-expr" && (b.kind === "comp-ratio" || b.kind === "cont")) {
    return inferSimplifyExprRule2(b, a);
  } else if ((a.kind === "cont" || a.kind === "rate" || a.kind === "quota") && (b.kind === "eval-expr" || b.kind === "eval-formula")) {
    return inferEvalToQuantityRule2([a], b);
  } else if ((a.kind === "eval-expr" || a.kind === "eval-formula") && (b.kind === "cont" || b.kind === "rate" || b.kind === "quota")) {
    return inferEvalToQuantityRule2([b], a);
  } else if (a.kind === "rate" && b.kind === "rate") {
    if (last2?.kind === "ratios") {
      return inferToRatiosRule2([a, b], last2);
    }
    if (last2?.kind === "linear-equation") {
      return inferSolveEquationRule2(a, b, last2);
    }
    if (last2?.kind === "rate") {
      return inferTrasitiveRateRule2(a, b, last2);
    }
    if (last2?.kind === "comp-ratio") {
      return inferToRatioCompareRule2(a, b, last2);
    }
    return inferRateRule2(a, b);
  } else if ((a.kind === "cont" || a.kind === "comp") && b.kind === "unit") {
    return inferConvertToUnitRule2(a, b);
  } else if (a.kind === "unit" && (b.kind === "cont" || b.kind === "comp")) {
    return inferConvertToUnitRule2(b, a);
  } else if (a.kind === "rate" && b.kind === "unit") {
    return inferConvertToUnitAsRate2(a, b);
  } else if (a.kind === "unit" && b.kind === "rate") {
    return inferConvertToUnitAsRate2(b, a);
  } else if (a.kind === "cont" && b.kind === "round") {
    return inferRoundToRule2(a, b);
  } else if (a.kind === "round" && b.kind === "cont") {
    return inferRoundToRule2(b, a);
  } else if (a.kind === "cont" && b.kind === "floor") {
    return inferFloorToRule2(a, b);
  } else if (a.kind === "floor" && b.kind === "cont") {
    return inferFloorToRule2(b, a);
  } else if (a.kind === "cont" && b.kind === "ceil") {
    return inferCeilToRule2(a, b);
  } else if (a.kind === "ceil" && b.kind === "cont") {
    return inferCeilToRule2(b, a);
  } else if (a.kind === "cont" && b.kind === "invert") {
    return inferInvertToRule2(a, b);
  } else if (a.kind === "invert" && b.kind === "cont") {
    return inferInvertToRule2(b, a);
  } else if (a.kind === "cont" && (b.kind === "number-fraction-part" || b.kind === "number-decimal-part")) {
    return inferSplitDecimalAndFractionPartsRule2(a, b);
  } else if ((a.kind === "number-fraction-part" || a.kind === "number-decimal-part") && b.kind === "cont") {
    return inferSplitDecimalAndFractionPartsRule2(b, a);
  } else if ((a.kind === "cont" || a.kind === "rate") && b.kind === "comp-angle") {
    return inferAngleCompareRule2(a, b);
  } else if (a.kind === "comp-angle" && (b.kind === "cont" || b.kind === "rate")) {
    return inferAngleCompareRule2(b, a);
  } else if (a.kind === "convert-percent" && b.kind === "ratio") {
    return inferTogglePartWholeAsPercentRule2(b);
  } else if (a.kind === "ratio" && b.kind === "convert-percent") {
    return inferTogglePartWholeAsPercentRule2(a);
  } else if (a.kind === "ratio" && b.kind === "ratio") {
    return kind === "diff" ? inferToDifferenceAsRatioRule2(a, b, last2) : kind === "comp-ratio" ? inferToPartWholeCompareRule2(a, b) : inferTransitiveRatioRule2(a, b);
  } else if (a.kind === "comp" && (b.kind === "cont" || b.kind === "rate")) {
    return kind === "comp-part-eq" && b.kind === "cont" ? inferPartEqualRule2(a, b, last2.nthPart) : inferCompareRule2(b, a);
  } else if ((a.kind === "cont" || a.kind == "rate") && b.kind === "comp") {
    return kind === "comp-part-eq" && a.kind === "cont" ? inferPartEqualRule2(b, a, last2.nthPart) : inferCompareRule2(a, b);
  } else if ((a.kind === "cont" || a.kind == "rate") && (b.kind === "cont" || b.kind == "quota" || b.kind === "rate") && kind == "rate") {
    return inferToRateRule2(a, b, last2);
  } else if ((b.kind === "cont" || b.kind == "rate") && (a.kind === "cont" || a.kind == "quota" || a.kind === "rate") && kind == "rate") {
    return inferToRateRule2(b, a, last2);
  } else if ((a.kind === "cont" || a.kind === "quota" || a.kind === "rate") && b.kind == "rate") {
    return kind === "ratio" ? inferToPartWholeRatio2(b, a, last2) : kind === "quota" && a.kind === "cont" ? inferRateQuotaRule2(a, b, last2) : inferRateRule2(a, b);
  } else if (a.kind === "rate" && (b.kind == "cont" || b.kind === "quota" || b.kind === "rate")) {
    return kind === "ratio" ? inferToPartWholeRatio2(a, b, last2) : kind === "quota" && b.kind === "cont" ? inferRateQuotaRule2(b, a, last2) : inferRateRule2(b, a);
  } else if (a.kind === "comp" && b.kind == "comp-ratio") {
    return kind === "comp" ? inferTransitiveCompareRule2(a, b) : inferRatioCompareToCompareRule2(b, a, kind === "nth-part" && last2);
  } else if (a.kind === "comp-ratio" && b.kind == "comp") {
    return kind === "comp" ? inferTransitiveCompareRule2(b, a) : inferRatioCompareToCompareRule2(a, b, kind === "nth-part" && last2);
  } else if (a.kind === "comp" && b.kind == "ratios") {
    return inferCompRatiosToCompRule2(b, a, kind === "nth-part" && last2);
  } else if (a.kind === "ratios" && b.kind == "comp") {
    return inferCompRatiosToCompRule2(a, b, kind === "nth-part" && last2);
  } else if (a.kind === "ratios-invert" && b.kind == "ratios") {
    return inferInvertRatiosRule2(b, a);
  } else if (a.kind === "ratios" && b.kind == "ratios-invert") {
    return inferInvertRatiosRule2(a, b);
  } else if (a.kind === "reverse" && b.kind == "ratios") {
    return inferReverseRatiosRule2(b, a);
  } else if (a.kind === "ratios" && b.kind == "reverse") {
    return inferReverseRatiosRule2(a, b);
  } else if (a.kind === "proportion" && b.kind == "ratios") {
    return inferProportionTwoPartRatioRule2(b, a);
  } else if (a.kind === "ratios" && b.kind == "proportion") {
    return inferProportionTwoPartRatioRule2(a, b);
  } else if (a.kind === "proportion" && b.kind == "comp-ratio") {
    return inferProportionRule2(b, a);
  } else if (a.kind === "comp-ratio" && b.kind == "proportion") {
    return inferProportionRule2(a, b);
  } else if (a.kind === "rest-quantity" && b.kind == "quota") {
    return inferRestQuantity2(b, a);
  } else if (a.kind === "quota" && b.kind == "rest-quantity") {
    return inferRestQuantity2(a, b);
  } else if (a.kind === "quota-quantity" && b.kind == "quota") {
    return inferQuotaQuantity2(b, a);
  } else if (a.kind === "quota" && b.kind == "quota-quantity") {
    return inferQuotaQuantity2(a, b);
  } else if (a.kind === "comp-ratio" && (b.kind === "cont" || b.kind === "rate")) {
    return inferRatioCompareRule2(b, a, kind === "nth-part" && last2);
  } else if ((a.kind === "cont" || a.kind === "rate") && b.kind === "comp-ratio") {
    return inferRatioCompareRule2(a, b, kind === "nth-part" && last2);
  } else if (a.kind === "comp-ratio" && b.kind === "convert-percent") {
    return inferConvertPercentRule2(a);
  } else if (a.kind === "convert-percent" && b.kind === "comp-ratio") {
    return inferConvertPercentRule2(b);
  } else if (a.kind === "complement-comp-ratio" && b.kind === "ratio") {
    return inferConvertPartWholeToRatioCompareRule2(b, a);
  } else if (a.kind === "ratio" && b.kind === "complement-comp-ratio") {
    return inferConvertPartWholeToRatioCompareRule2(a, b);
  } else if (a.kind === "comp-ratio" && b.kind === "ratio") {
    return b.ratio == null ? inferConvertRatioCompareToRatioRule2(a) : inferPartWholeCompareRule2(a, b);
  } else if (a.kind === "ratio" && b.kind === "comp-ratio") {
    return a.ratio == null ? inferConvertRatioCompareToRatioRule2(b) : inferPartWholeCompareRule2(b, a);
  } else if (a.kind === "comp-ratio" && b.kind === "ratios") {
    return a.ratio == null ? inferConvertTwoPartRatioToRatioCompareRule2(b, a) : inferConvertRatioCompareToTwoPartRatioRule2(a, b, kind === "ratios-base" && last2);
  } else if (a.kind === "ratios" && b.kind === "comp-ratio") {
    return b.ratio == null ? inferConvertTwoPartRatioToRatioCompareRule2(a, b) : inferConvertRatioCompareToTwoPartRatioRule2(b, a, kind === "ratios-base" && last2);
  } else if (a.kind === "comp-ratio" && b.kind === "invert-comp-ratio") {
    return inferInvertRatioCompareRule2(a);
  } else if (a.kind === "invert-comp-ratio" && b.kind === "comp-ratio") {
    return inferInvertRatioCompareRule2(b);
  } else if (a.kind === "comp-ratio" && b.kind === "comp-ratio") {
    return kind === "diff" ? inferToDifferenceAsRatioRule2(a, b, last2) : inferTransitiveRatioCompareRule2(a, b);
  } else if (a.kind === "ratios" && b.kind === "ratios") {
    return inferTransitiveRatiosCompareRule2(a, b);
  } else if (a.kind === "cont" && b.kind === "ratio") {
    return inferPartToWholeRule2(a, b);
  } else if (a.kind === "ratio" && b.kind === "cont") {
    return inferPartToWholeRule2(b, a);
  } else if (a.kind === "complement" && b.kind === "ratio") {
    return inferPartWholeComplementRule2(a, b);
  } else if (a.kind === "ratio" && b.kind === "complement") {
    return inferPartWholeComplementRule2(b, a);
  } else if (a.kind === "nth-part" && b.kind === "ratios") {
    return kind === "ratio" ? inferConvertPartToPartToPartWholeRule2(a, b, last2) : null;
  } else if (a.kind === "ratios" && b.kind === "nth-part") {
    return kind === "ratio" ? inferConvertPartToPartToPartWholeRule2(b, a, last2) : null;
  } else if (a.kind === "rate" && b.kind == "ratios") {
    if (kind === "nth-factor") {
      return inferNthPartFactorByRule2(b, a, last2);
    } else if (kind === "nth-scale") {
      return inferNthPartScaleByRule2(b, a, last2);
    } else {
      return inferPartToPartRule2(a, b, kind === "nth-part" && last2);
    }
  } else if (a.kind === "ratios" && b.kind == "rate") {
    if (kind === "nth-factor") {
      return inferNthPartFactorByRule2(a, b, last2);
    } else if (kind === "nth-scale") {
      return inferNthPartScaleByRule2(a, b, last2);
    } else {
      return inferPartToPartRule2(b, a, kind === "nth-part" && last2);
    }
  } else if (a.kind === "cont" && b.kind == "balanced-partition") {
    return inferBalancedPartitionRule2(a, b, kind === "nth-part" && last2);
  } else if (a.kind === "balanced-partition" && b.kind == "cont") {
    return inferBalancedPartitionRule2(b, a, kind === "nth-part" && last2);
  } else if (a.kind === "cont" && b.kind == "ratios") {
    return kind === "scale" ? inferMapRatiosByFactorRule2(b, a) : kind === "scale-invert" ? inferMapRatiosByFactorRule2(b, a, true) : kind === "nth-factor" ? inferNthPartFactorByRule2(b, a, last2) : kind === "nth-part" ? inferPartToPartRule2(a, b, last2) : inferPartToPartRule2(a, b);
  } else if (a.kind === "ratios" && b.kind == "cont") {
    return kind === "scale" ? inferMapRatiosByFactorRule2(a, b) : kind === "scale-invert" ? inferMapRatiosByFactorRule2(a, b, true) : kind === "nth-factor" ? inferNthPartFactorByRule2(a, b, last2) : kind === "nth-part" ? inferPartToPartRule2(b, a, last2) : inferPartToPartRule2(b, a);
  } else if (a.kind === "ratios" && b.kind === "quota") {
    return inferPartToPartRule2(b, a);
  } else if (a.kind === "quota" && b.kind === "ratios") {
    return inferPartToPartRule2(a, b);
  } else if (a.kind === "cont" && b.kind === "comp-diff") {
    return inferCompareDiffRule2(a, b);
  } else if (a.kind === "comp-diff" && b.kind === "cont") {
    return inferCompareDiffRule2(b, a);
  } else if (a.kind === "sequence" && b.kind === "cont") {
    return kind === "nth" ? inferNthPositionRule2(b, a, last2.entity) : inferNthTermRule2(b, a);
  } else if (a.kind === "cont" && b.kind === "sequence") {
    return kind === "nth" ? inferNthPositionRule2(a, b, last2.entity) : inferNthTermRule2(a, b);
  } else if (a.kind === "pattern" && b.kind === "cont") {
    return kind === "nth" ? inferNthPositionRule2(b, a, last2.entity) : inferNthTermRule2(b, a);
  } else if (a.kind === "cont" && b.kind === "pattern") {
    return kind === "nth" ? inferNthPositionRule2(a, b, last2.entity) : inferNthTermRule2(a, b);
  } else if (a.kind === "cont" && b.kind === "transfer") {
    return inferTransferRule2(a, b, "after");
  } else if (a.kind === "transfer" && b.kind === "cont") {
    return inferTransferRule2(b, a, "before");
  } else if (a.kind === "cont" && b.kind === "delta") {
    return inferDeltaRule2(a, b, "after");
  } else if (a.kind === "delta" && b.kind === "cont") {
    return inferDeltaRule2(b, a, "before");
  } else if (a.kind === "comp" && b.kind === "delta") {
    return inferConvertCompareToDeltaRule2(a, b);
  } else if (a.kind === "delta" && b.kind === "comp") {
    return inferConvertDeltaToCompareRule2(a, b);
  } else if (a.kind === "comp" && b.kind === "comp") {
    return inferCompareToRateRule2(b, a, kind === "rate" && last2);
  } else {
    return null;
  }
}
function abs2(v) {
  return Math.abs(v);
}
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
  return abs2(a * b) / gcdCalc2([a, b]);
}
function lcdCalc2(numbers) {
  return numbers.reduce((acc, num) => lcdCalcEx2(acc, num), 1);
}
function sequencer2(sequence) {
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
function nthQuadraticElements2(firstElement, secondElement, secondDifference) {
  const A = secondDifference / 2;
  const B = secondElement - firstElement - 3 * A;
  const C = firstElement - (A + B);
  return { A, B, C };
}
function nthQuadraticElementFromDifference2(firstElement, secondElement, secondDifference, n) {
  const { A, B, C } = nthQuadraticElements2(firstElement, secondElement, secondDifference);
  return A * n ** 2 + B * n + C;
}
function findPositionInQuadraticSequence2(nthTermValue, first, second, secondDifference) {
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
function primeFactorization2(numbers) {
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
function gcdFromPrimeFactors2(primeFactors) {
  const intersection22 = (arr1, arr2) => {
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
  return primeFactors.reduce((acc, curr) => intersection22(acc, curr), primeFactors[0] || []);
}
function lcdFromPrimeFactors2(primeFactors) {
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
  return primeFactors.reduce((acc, curr) => union(acc, curr), []);
}
function ratiosToBaseForm2(ratios) {
  let precision = 1e6;
  let nums = ratios.map((r) => Math.round(r * precision));
  function gcd2(a, b) {
    return b === 0 ? a : gcd2(b, a % b);
  }
  let overallGCD = nums.reduce((a, b) => gcd2(a, b));
  return nums.map((v) => v / overallGCD);
}
function computeOtherAngle2(a, relationship) {
  const quantity = a.quantity;
  switch (relationship) {
    case "complementary":
      return isNumber2(quantity) ? 90 - quantity : wrapToQuantity2(`90 - a.quantity`, { a });
    // Sum must be 90°
    case "supplementary":
    case "sameSide":
      return isNumber2(quantity) ? 180 - quantity : wrapToQuantity2(`180 - a.quantity`, { a });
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
      return isNumber2(quantity) ? quantity : wrapToQuantity2(`a.quantity`, { a });
    // Equal angles
    case "isosceles-triangle-at-the-apex":
      return isNumber2(quantity) ? 180 - quantity * 2 : wrapToQuantity2(`180 - (a.quantity * 2)`, { a });
    // apex compute
    case "isosceles-triangle-at-the-base":
      return isNumber2(quantity) ? (180 - quantity) / 2 : wrapToQuantity2(`(180 - a.quantity) / 2`, { a });
    // base compute
    default:
      throw "Unknown Angle Relationship";
  }
}
function formatAngle2(relationship) {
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
function sequenceOptions2(seqType) {
  return [
    { tex: "stejn\xFD rozd\xEDl", result: `${seqType.kind === "arithmetic" ? formatNumber2(seqType.commonDifference) : "chybn\u011B"}`, ok: seqType.kind === "arithmetic" },
    { tex: "stejn\xFD druh\xFD rozd\xEDl", result: `${seqType.kind === "quadratic" ? formatNumber2(seqType.secondDifference) : "chybn\u011B"}`, ok: seqType.kind === "quadratic" },
    { tex: "stejn\xFD pom\u011Br", result: `${seqType.kind === "geometric" ? formatNumber2(seqType.commonRatio) : "chybn\u011B"}`, ok: seqType.kind === "geometric" }
  ];
}
function normalizeToAgent2(agent) {
  return Array.isArray(agent) ? agent : [agent];
}
function joinAgent2(a) {
  return Array.isArray(a) ? a.join() : a;
}
function singleAgent2(a) {
  if (Array.isArray(a)) {
    if (a.length > 1) {
      throw `Multiple agents found ${a.join()}.`;
    }
    return a[0];
  } else {
    return a;
  }
}
function arrayDiffs2(arr1, arr2) {
  const set1 = new Set(arr1);
  const set2 = new Set(arr2);
  const intersection22 = [];
  const onlyInArr1 = [];
  const onlyInArr2 = [];
  for (const item of set1) {
    if (set2.has(item)) {
      intersection22.push(item);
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
function complementAgent2(a, b) {
  const setB = new Set(b);
  return a.filter((x) => !setB.has(x));
}
function intersection2(...arrays) {
  if (arrays.length === 0) return [];
  arrays.sort((a, b) => a.length - b.length);
  return arrays[0].filter(
    (item) => arrays.slice(1).every((arr) => arr.includes(item))
  );
}
function complementSingleAgent2(a, arr) {
  if (a.length === 1) return a[0];
  const complements = complementAgent2(a, arr.length > 1 ? intersection2(...arr) : arr[0]);
  return singleAgent2(complements.join());
}
function equalAgent2(f, s) {
  const a = normalizeToAgent2(f);
  const b = normalizeToAgent2(s);
  return a.join() === b.join() || a.some((d) => b.includes(d));
}
function mergeAgents2(f, s) {
  return [.../* @__PURE__ */ new Set([...f, ...normalizeToAgent2(s)])];
}
function mergeAgent2(agent, newAgent, array) {
  const arr = Array.isArray(array) ? array : [array];
  const i = arr.indexOf(agent);
  return i !== -1 ? arr.toSpliced(i, 1, newAgent) : newAgent;
}
function isEntityBase2(value) {
  return value.entity != null;
}
function toEntity2(entity) {
  return isEntityBase2(entity) ? entity : { entity };
}
function isSameEntity2(eF, eS) {
  const f = isEntityBase2(eF) ? eF : toEntity2(eF);
  const s = isEntityBase2(eS) ? eS : toEntity2(eS);
  return f.entity == s.entity && f.unit == s.unit;
}
function extractKinds2(...args) {
  return args.filter((d) => d != null && d.kind != null).map((d) => d.kind);
}
function isNumber2(quantity) {
  return typeof quantity === "number";
}
function isExpressionNode2(quantity) {
  return quantity?.expression != null;
}
function areNumbers2(ratios) {
  return ratios.every((d) => isNumber2(d));
}
function areTupleNumbers2(ratios) {
  return ratios.every((d) => d.every((d2) => isNumber2(d2)));
}
function wrapToQuantity2(expression, context) {
  return { expression, context: convertContext2(context) };
}
function wrapToRatio2(expression, context) {
  return { expression, context: convertContext2(context) };
}
function convertContext2(context) {
  return Object.entries(context).reduce((out, [key, value]) => {
    out[key] = isRatioPredicate2(value) && isNumber2(value.ratio) ? {
      ...value,
      ratio: helpers2.convertToFraction(value.ratio)
    } : value;
    return out;
  }, {});
}
function formatNumber2(d) {
  return d.toLocaleString("cs-CZ", { maximumFractionDigits: 6, minimumFractionDigits: 0 });
}
function formatRatio2(d, asPercent) {
  if (asPercent) return `${formatNumber2(d * 100)}`;
  return globalFormatRatioAsLatex2 ? helpers2.convertToFractionAsLatex(d) : d > -2 && d < 2 ? helpers2.convertToFraction(d) : formatNumber2(d);
}
function containerQuestion2(d) {
  return `${computeQuestion2(d.quantity)} ${d.agent}${formatEntity2(d)}?`;
}
function computeQuestion2(d) {
  return isNumber2(d) ? "Vypo\u010Dti" : "Vyj\xE1d\u0159i v\xFDrazem s prom\u011Bnnou";
}
function toGenerAgent2(a) {
  return {
    kind: "cont",
    agent: [a.entity],
    quantity: a.quantity,
    entity: ""
  };
}
function formatEntity2(d) {
  return d.entity || d.unit ? `(${[d.unit, d.entity].filter((d2) => d2 != null && d2 != "").join(" ")})` : "";
}
function resultAsQuestion2(result, { name, inputParameters }) {
  return {
    name,
    inputParameters,
    question: "",
    result,
    options: []
  };
}
function formatOrder2(order) {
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
function getAgentName2(agent, transferOrder) {
  const name = transferOrder === "before" ? agent.nameBefore : agent.nameAfter;
  return name ?? agent.name;
}
var unique2 = (value, index, array) => array.indexOf(value) === index;
var regexSqrt2 = /sqrt\s*(?:\(([^)]+)\)|([A-Za-z0-9+\-*/\s]+))/g;
function replaceSqrt2(str) {
  return str.replace(regexSqrt2, "\\sqrt{$1$2}");
}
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
  const a = gcd(n, d);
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
function gcd(a, b) {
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
    a = gcd(P["d"], P["n"]);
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
    return newFraction(gcd(P["n"], this["n"]) * gcd(P["d"], this["d"]), P["d"] * this["d"]);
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
    return newFraction(P["n"] * this["n"], gcd(P["n"], this["n"]) * gcd(P["d"], this["d"]));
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
      const gcdValue = gcd(curN, curD);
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
    const cont = thisABS["toContinued"]();
    for (let i = 1; i < cont.length; i++) {
      let s = newFraction(cont[i - 1], C_ONE);
      for (let k = i - 2; k >= 0; k--) {
        s = s["inverse"]()["add"](cont[k]);
      }
      let t = s["sub"](thisABS);
      if (t["n"] * ieps < t["d"]) {
        return s["mul"](this["s"]);
      }
    }
    return this;
  }
};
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
  to(to2) {
    var _a, _b;
    if (this.origin == null)
      throw new Error(".to must be called after .from");
    this.destination = this.getUnit(to2);
    if (this.destination == null) {
      this.throwUnsupportedUnitError(to2);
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
      const ratio = (_b = anchor[destination.system]) === null || _b === void 0 ? void 0 : _b.ratio;
      if (typeof transform === "function") {
        result = transform(result);
      } else if (typeof ratio === "number") {
        result *= ratio;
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
  var sum = 0;
  var larg = 0;
  for (var i = 0; i < arguments.length; i++) {
    var arg = Math.abs(arguments[i]);
    var div2;
    if (larg < arg) {
      div2 = larg / arg;
      sum = sum * div2 * div2 + 1;
      larg = arg;
    } else if (arg > 0) {
      div2 = arg / larg;
      sum += div2 * div2;
    } else {
      sum += arg;
    }
  }
  return larg === Infinity ? Infinity : larg * Math.sqrt(sum);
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
  return gcdCalc22(args);
};
parser.functions.lcd = function(...args) {
  return lcdCalc22(args);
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
function gcdCalc22(numbers) {
  let num = 2, res = 1;
  while (num <= Math.min(...numbers)) {
    if (numbers.every((n) => n % num === 0)) {
      res = num;
    }
    num++;
  }
  return res;
}
function lcdCalcEx22(a, b) {
  return Math.abs(a * b) / gcdCalc22([a, b]);
}
function lcdCalc22(numbers) {
  return numbers.reduce((acc, num) => lcdCalcEx22(acc, num), 1);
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
  convertToUnit: (d, from, to2) => convert(d).from(from).to(to2),
  unitAnchor: (unit) => convert().getUnit(unit)?.unit?.to_anchor,
  solveLinearEquation: (first, second, variable) => solveLinearEquation(first, second, variable),
  solveQuadraticEquation: (first, second, variable) => solveQuadraticEquation(first, second, variable),
  evalExpression: (expression, quantity) => evalExpression(expression, quantity),
  evalNodeToNumber: (expression) => evaluateNodeToNumber(expression),
  substituteContext: (expression, context) => substituteContext(expression, context)
});
var inferenceRuleWithQuestion2 = inferenceRuleWithQuestion;
function isPredicate(node) {
  return node.kind != null;
}
function deduce(...children) {
  return to(...children.concat(inferenceRule2.apply(null, children.map((d) => isPredicate(d) ? d : d.children.slice(-1)[0]))));
}
function to(...children) {
  return { children };
}
function computeTreeMetrics(node, level = 0, levels = {}, predicates = [], rules = [], formulas = [], useBase, deduceMap = /* @__PURE__ */ new Map()) {
  if (isPredicate(node)) {
    levels[level] = (levels[level] || 0) + 1;
    if (node.kind === "eval-formula" && node.formulaName != null && !formulas.includes(node.formulaName)) {
      formulas.push(node.formulaName);
    }
    return {
      depth: level + 1,
      width: Math.max(...Object.values(levels)),
      predicates: predicates.includes(node.kind) ? predicates : predicates.concat(node.kind),
      useBase: useBase || node.kind == "ratios" && node.useBase,
      rules,
      formulas
    };
  }
  if (node.children) {
    levels[level] = (levels[level] || 0) + 1;
    let maxDepth = level + 1;
    for (let i = 0; i != node.children.length; i++) {
      const child = node.children[i];
      const isConclusion = i === node.children.length - 1;
      if (isConclusion) {
        if (isPredicate(child) && !deduceMap.has(child)) {
          deduceMap.set(child, child);
        }
        const inputParameters = mapNodeChildrenToPredicates(node);
        const result = inferenceRuleWithQuestion2(inputParameters);
        rules.push({
          name: result.name,
          inputs: inputParameters.filter((d) => d != null && d.kind != null).map((d) => d.kind),
          axioms: inputParameters.map((d) => !deduceMap.has(d)),
          inputParameters,
          result
        });
      }
      const metrics = computeTreeMetrics(child, level + 1, levels, predicates, rules, formulas, useBase, deduceMap);
      predicates = metrics.predicates;
      useBase = metrics.useBase;
      maxDepth = Math.max(maxDepth, metrics.depth);
    }
    return { depth: maxDepth, width: Math.max(...Object.values(levels)), predicates, rules, formulas, useBase };
  }
  return { depth: level, width: Math.max(...Object.values(levels)), predicates, rules, formulas, useBase };
}
function isEmptyOrWhiteSpace(value) {
  return value == null || typeof value === "string" && value.trim() === "";
}
function mapNodeChildrenToPredicates(node) {
  return node.children.map((d) => isPredicate(d) ? d : d.children.slice(-1)[0]);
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
    const { A, B, C } = nthQuadraticElements2(first, second, type.secondDifference);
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
function concatString(strings, ...substitutions) {
  const formattedString = strings.reduce((acc, curr, i) => {
    const substitution = substitutions[i];
    const res = substitution ? `${curr}${Array.isArray(substitution) ? substitution.join("") : substitution}` : curr;
    return `${acc}${res}`;
  }, "");
  return formattedString;
}
function isObjectContext(context) {
  return context != null && typeof context === "object";
}

// src/utils/color.utils.js
var colors2 = {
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

// src/utils/drag.utils.ts
function convertState(row) {
  return convertRow(row);
}
var colorCodes = Object.keys(colors2);
function convertRow(row) {
  return {
    children: row.items.map(
      (item) => item.type === "row" ? convertRow(item) : convertTile(item)
    )
  };
}
function convertTile(tile) {
  return {
    ...tile.predicate
  };
}
var uniqueId = () => `id-${Math.random().toString(36).slice(2, 10)}`;
function mapDeduceTree(node, nodeMap = /* @__PURE__ */ new Map(), colorMap = /* @__PURE__ */ new Map()) {
  if (isPredicate(node)) {
    if (!colorMap.has(node)) {
      colorMap.set(node, colorCodes[colorMap.size % colorCodes.length]);
    }
    const newTile = {
      type: "tile",
      id: `tile-${uniqueId()}`,
      label: node.kind,
      predicate: node,
      color: colors2[colorMap.get(node)] ?? "white"
    };
    nodeMap.set(newTile.id, node);
    return newTile;
  }
  const newChildren = [];
  if (node.children && Array.isArray(node.children)) {
    for (let i = 0; i != node.children.length; i++) {
      const child = node.children[i];
      const isConclusion = i === node.children.length - 1;
      if (isConclusion && isPredicate(child) && !colorMap.has(child)) {
      } else {
        newChildren.push(mapDeduceTree(child, nodeMap, colorMap));
      }
    }
  }
  const items = newChildren;
  const conclusion = node.children.slice(-1)[0];
  const result = {
    type: "row",
    id: `row-${uniqueId()}`,
    items,
    color: colors2[colorMap.get(conclusion)] ?? "white"
  };
  nodeMap.set(result.id, conclusion);
  return result;
}
function deduceEx(node, context = { deductions: [] }) {
  if (node.type === "tile") {
    return node.predicate;
  }
  const nodes = node.items.map((d) => deduceEx(d, context));
  let treeNode;
  try {
    treeNode = deduce(...nodes);
    context.deductions.push(treeNode);
  } catch (e) {
    return null;
  }
  return treeNode;
}
function inference(node) {
  if (isPredicate(node)) {
    return node;
  }
  const predicates = node.children.map(inference);
  let predicate;
  try {
    predicate = node.children.slice(-1)[0];
  } catch (e) {
    console.warn(e);
    predicate = null;
  }
  return predicate;
}
function infer(node) {
  if (node.type === "tile") {
    return node;
  }
  const tiles = node.items.map(infer);
  const predicates = tiles.map((d) => d.predicate);
  let predicate;
  try {
    predicate = inferenceRule(...predicates);
  } catch (e) {
    predicate = null;
  }
  const result = {
    type: "tile",
    id: "new",
    label: predicate != null ? predicate.kind : "N/A",
    predicate,
    color: "white"
  };
  return result;
}
function getAtPath(obj, path) {
  let cur = obj;
  for (const key of path) {
    cur = cur[key];
  }
  return cur;
}
function computeTreeDepth(d) {
  return computeTreeMetrics(d).depth;
}
function isLastPredicate(d) {
  return d.kind === "sum" || d.kind === "sum-combine" || d.kind === "nth-part";
}
export {
  computeTreeDepth,
  convertState,
  deduceEx,
  getAtPath,
  infer,
  inference,
  isLastPredicate,
  mapDeduceTree
};
/*!
 Based on ndef.parser, by Raphael Graf(r@undefined.ch)
 http://www.undefined.ch/mparser/index.html

 Ported to JavaScript and modified by Matthew Crumley (email@matthewcrumley.com, http://silentmatt.com/)

 You are free to use and modify this code in anyway you find useful. Please leave this comment in the code
 to acknowledge its original source. If you feel like it, I enjoy hearing about projects that use my code,
 but don't feel like you have to let me know or ask permission.
*/
