export const baseDomain = "https://raw.githubusercontent.com/rsamec/cermat/refs/heads/main";
//export const baseDomain = 'https://www.eforms.cz';
export const baseDomainPublic = `${baseDomain}/public`;
export const baseMediaPublic = 'https://media.cermatdata.cz'

export function formatPdfFileName({ pageSize, columnsCount, orientation }) {
  return `${pageSize}-sloupce-${columnsCount}${orientation == 'landscape' ? '-landscape' : ''}`
}

export function normalizeImageUrlsToAbsoluteUrls(markdown, segments) {
  const regex = /\]\((.*?)\)/g;
  const replacedMarkdown = markdown.replace(regex, (match, imageUrl) => {
    const modifiedImageUrl = segments.concat(imageUrl.replace('./', '')).join('/');
    // Reconstruct the markdown with the modified image URL
    return `](${modifiedImageUrl})`;
  });
  return replacedMarkdown;
}

export function parseCode(code) {
  const subject = code[0] === "C" ? 'cz' : code[0] === "M" ? 'math' : code[0] === "A" ? 'en' : code[0] === "D" ? 'de' : null;
  const grade = code[1];
  const period = grade == 5 ? "8" : grade == 7 ? "6" : grade == 9 ? "4" : "diploma"
  const order = code[2];

  const year = code.slice(-4);
  return { subject, grade, order, period, year, code }
}

export function formatGrade(grade) {
  switch (grade) {
    case "9":
      return "čtyřleté";
    case "7":
      return "šestileté";
    case "5":
      return "osmileté";
    default:
      return "maturita";
  }
}
export function formatGradeAlt(grade) {
  switch (grade) {
    case "9":
    case "7":
    case "5":
      return `${grade}. ročník`
    default:
      return "maturita";
  }
}

export function formatSubject(subject) {
  switch (subject) {
    case "cz":
      return "Čeština";
    case "math":
      return "Matika";
    case "en":
      return "Angličtina";
    case "de":
      return "Němčina";
    default:
      return subject;
  }
}

export function formatPeriod(period) {
  switch (period) {
    case '4':
      return "čtyřleté";
    case '6':
      return "šestileté";
    case '8':
      return "osmileté";
    default:
      return "maturita";
  }
}
export function formatCode(code) {
  const { subject, grade, order, year, period } = parseCode(code);
  return `${formatSubject(subject)} ${formatGrade(grade)} ${year} ${formatVersion({ order, period })}`;
}

export function formatCodeAlt(code) {
  const { subject, grade, order, year, period } = parseCode(code);
  return `${formatSubject(subject)} ${formatGradeAlt(grade)} ${year} ${formatVersion({ order, period })}`;
}

export function formatShortCode(code) {
  const { order, year, period } = parseCode(code);
  return `${year} - ${formatVersion({ order, period })}`;
}
export function formatShortCodeAlt(code) {
  const { order, year, period, grade } = parseCode(code);
  return `${year} ${formatGradeAlt(grade)} ${formatVersion({ order, period })}`;
}

export function formatVersionByCode(code) {
  const { order, period } = parseCode(code);
  return formatVersion({ order, period });
}

export function groupBySchoolYear(dates) {
  return Object.groupBy(dates, date => {
    const [year, month] = date.split("-").map(Number);
    const startYear = month >= 9 ? year : year - 1;

    return `${startYear}/${startYear + 1}`;
  });
}

export function formatVersion({ order, period } = {}) {

  let version = order;
  if (period === "diploma") {
    version = order === "A" ? "jaro" : order === "B" ? "podzim" : order;
  } else {
    version =
      order === "A"
        ? "1.řádný"
        : order === "B"
          ? "2.řádný"
          : order === "C"
            ? "1.náhr."
            : order === "D"
              ? "2.náhr."
              : order === "I"
                ? "ilustrační"
                : order;

  }
  return version;
}
const auth = import.meta.env?.GH_TOKEN != null ? {
  Authorization: `Bearer ${import.meta.env.GH_TOKEN}`,  
} : {}
export async function text(url) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'text/plain',
      ...auth,
    }
  });
  if (!response.ok) throw new Error(`fetch failed: ${response.status}, ${auth}`);
  return await response.text();
}
async function jsonGet(url) {
  const response = await fetch(url, {
    headers: {
      'content-type': 'application/json',
      ...auth,
    }
  });
  if (!response.ok) throw new Error(`fetch failed: ${response.status}, ${auth}`);
  return await response.json();
}

export async function json(url, data) {
  if (data == null) {
    return await jsonGet(url)
  }
  const response = await fetch(url,
    {
      headers: {
        'content-type': 'application/json',
        ...auth,
      },
      method: data != null ? "POST" : "GET",
      ...(data && { body: JSON.stringify(data) })
    });
  if (!response.ok) throw new Error(`fetch failed: ${response.status}, ${auth}`);
  return await response.json();
}
export function getQuestionIds(metadata, subject) {  
  return (subject === "cz" || subject === "math")
    ? Object.keys(metadata.children).map(d => parseInt(d, 10))
    : Object.values(metadata.children).flatMap(d => Object.keys(d.children ?? {})).map(d => d.split(".")[1]);
}

function removeDiacritics(input) {
  return input
    .normalize("NFD") // Normalize the string into decomposed form
    .replace(/[\u0300-\u036f]/g, ""); // Remove diacritical marks
}
export function normalizeLatex(result) {
  const val = result
    .replace(/\\\[/g, '$$$')
    .replace(/\\\]/g, '$$$')
    .replace(/\\\(\s*/g, '$')
    .replace(/\s*\\\)/g, '$')
    .replace(/\\text\{([^}]*)\}/g, (match, group) => {
      return `\\text{${removeDiacritics(group)}}`;
    })
  return val;
}

export function isEmptyOrWhiteSpace(value) {
  return value == null || (typeof value === 'string' && value.trim() === '');
};


export function uniqueQuestionCount(obj) {
  if (obj == null) {
    return 0;
  }
  const keys = Object.keys(obj);
  return keys.map(d => d.split('.')[0]).filter((d, i, arr) => arr.indexOf(d) === i).length
}

export function formatNumber(d) {
  return d.toLocaleString("cs-CZ", { maximumFractionDigits: 2, minimumFractionDigits: 0 })
}
const maxFileNameLength = 63;
export function normalizeAssetFileName(fileName) {
  const parts = fileName.split(".")
  const name = parts[0];
  const ext = parts[parts.length - 1]
  const normalized = name.length > maxFileNameLength ? name.substring(0, maxFileNameLength) : name;
  return `${normalized.replaceAll(" ", "_").replaceAll(":", "_")}.${ext}`;
}