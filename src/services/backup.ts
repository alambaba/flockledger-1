const SPREADSHEET_ID = "1lG8pY2FmgXDw4TOUyegGF2wy8-2yiJ6ZgmCHP90GgKg"
const SHEET_NAME = "FlockLedger";

function doGet() {
  return ContentService
    .createTextOutput("FlockLedger Google Sheets Backup is working!")
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    if (!data || !Array.isArray(data.entries)) {
      throw new Error("Invalid backup data: entries array missing.");
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);

    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }

    const headers = [
      "Entry ID",
      "Backup Date",
      "Farm ID",
      "Farm Name",
      "Date",
      "Category",
      "SubCategory",
      "Title",
      "Amount (PKR)",
      "Sheep Count",
      "Shepherd",
      "Note",
      "Payment Method",
      "Logged By",
      "Has Receipt"
    ];

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet.setFrozenRows(1);
    }

    const rows = data.entries.map(function(entry) {
      return [
        entry.id || "",
        data.backupDate || "",
        data.farmId || "",
        data.farmName || "",
        entry.date || "",
        entry.category || "",
        entry.subCategory || "",
        entry.title || "",
        Number(entry.amount || 0),
        Number(entry.livestockCount || 0),
        entry.shepherdName || "",
        entry.note || "",
        entry.paymentMethod || "CASH",
        entry.loggedBy || "",
        entry.hasReceipt ? "YES" : "NO"
      ];
    });

    if (rows.length > 0) {
      sheet.getRange(
        sheet.getLastRow() + 1,
        1,
        rows.length,
        headers.length
      ).setValues(rows);
    }

    SpreadsheetApp.flush();

    return ContentService
      .createTextOutput(JSON.stringify({
        status: "ok",
        rowsSaved: rows.length,
        message: "FlockLedger backup saved successfully"
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        status: "error",
        message: error.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}