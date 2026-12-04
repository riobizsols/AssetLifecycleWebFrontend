import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const formatDate = (value) => {
  if (!value) return "";
  const text = String(value);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return text;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

const stamp = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
};

const fieldRows = (property) => {
  const rows = [
    ["Property ID", property.asset_id || ""],
    ["Type", property.asset_type_name || ""],
    ["Location", property.location || ""],
    ["Land area (sqft)", property.land_area_sqft != null ? String(property.land_area_sqft) : ""],
    ["Tax due date", formatDate(property.tax_due_date)],
  ];
  (property.details || []).forEach((detail) => {
    rows.push([detail.label || "Detail", detail.value || ""]);
  });
  const files = property.files || [];
  if (!files.length) {
    rows.push(["Files", ""]);
  } else {
    files.forEach((file) => {
      const label = file.name || "File";
      const name = file.file_name && file.file_name !== label ? `${label} — ${file.file_name}` : label;
      rows.push(["File", name]);
    });
  }
  return rows;
};

export function downloadPropertiesPdf(properties) {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  doc.setFontSize(16);
  doc.setTextColor(14, 47, 75);
  doc.text("Properties", 40, 42);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`${properties.length} selected`, 40, 58);
  doc.setTextColor(0);

  let startY = 74;
  properties.forEach((property) => {
    if (startY > 700) {
      doc.addPage();
      startY = 40;
    }
    doc.setFontSize(12);
    doc.setTextColor(14, 47, 75);
    doc.text(String(property.name || property.asset_id || "Property"), 40, startY);
    doc.setTextColor(0);
    autoTable(doc, {
      startY: startY + 10,
      head: [["Field", "Value"]],
      body: fieldRows(property),
      styles: { fontSize: 9, cellPadding: 4 },
      headStyles: { fillColor: [0, 47, 95] },
      columnStyles: { 0: { cellWidth: 150, fontStyle: "bold" } },
      margin: { left: 40, right: 40 },
    });
    startY = (doc.lastAutoTable?.finalY || startY) + 28;
  });

  doc.save(`Properties_${stamp()}.pdf`);
}

export function downloadPropertiesExcel(properties) {
  const rows = [["Property", "Property ID", "Field", "Value"]];
  properties.forEach((property) => {
    fieldRows(property).forEach(([field, value]) => {
      rows.push([property.name || "", property.asset_id || "", field, value]);
    });
  });
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet["!cols"] = [{ wch: 28 }, { wch: 16 }, { wch: 24 }, { wch: 48 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Properties");
  XLSX.writeFile(workbook, `Properties_${stamp()}.xlsx`);
}
