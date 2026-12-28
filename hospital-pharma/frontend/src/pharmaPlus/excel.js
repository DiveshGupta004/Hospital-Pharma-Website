async function workbook() {
  const { default: Excel } = await import("exceljs");
  return new Excel.Workbook();
}
export async function exportBook(sheets) {
  const book = await workbook();
  for (const [title, rows] of Object.entries(sheets)) {
    const sheet = book.addWorksheet(title);
    sheet.addRows(rows);
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach((c) => (c.width = 26));
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([await book.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  link.download = "pharmacy.xlsx";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
export async function readBook(file) {
  if (
    !file ||
    !file.name.toLowerCase().endsWith(".xlsx") ||
    file.size > 1048576
  )
    throw Error("Choose a .xlsx file up to 1 MB.");
  const book = await workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0],
    lines = [];
  if (!sheet || sheet.rowCount > 101 || sheet.columnCount > 7)
    throw Error("Use up to 100 rows and 7 columns on sheet one.");
  sheet.eachRow((row) => {
    const values = Array.from({ length: sheet.columnCount }, (_, i) => {
      const v = row.getCell(i + 1).value ?? "";
      if (!["number", "string"].includes(typeof v) || /[\r\n\t]/.test(v))
        throw Error("Use plain text and numbers only.");
      return String(v).trim();
    });
    if (
      !lines.length &&
      values[0].toLowerCase() === "name" &&
      values[1]?.toLowerCase() === "strength"
    )
      return;
    lines.push(values.join("\t"));
  });
  return lines.join("\n");
}
