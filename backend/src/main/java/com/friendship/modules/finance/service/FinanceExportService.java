package com.friendship.modules.finance.service;

import com.friendship.modules.finance.dto.FinanceResponses.FinanceKpisDto;
import com.friendship.modules.finance.dto.FinanceResponses.FinanceReportResponse;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

@Service
public class FinanceExportService {

    public byte[] toExcel(FinanceReportResponse report) {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Financial Report");
            CellStyle headerStyle = workbook.createCellStyle();
            XSSFFont font = workbook.createFont();
            font.setBold(true);
            headerStyle.setFont(font);

            int rowIdx = 0;
            Row titleRow = sheet.createRow(rowIdx++);
            titleRow.createCell(0).setCellValue(report.title());
            Row periodRow = sheet.createRow(rowIdx++);
            periodRow.createCell(0).setCellValue("Period: " + report.startDate() + " to " + report.endDate() + " (" + report.period() + ")");
            rowIdx++;

            FinanceKpisDto k = report.summary();
            if (k != null) {
                Row kpiHead = sheet.createRow(rowIdx++);
                kpiHead.createCell(0).setCellValue("Total Revenue (INR)");
                kpiHead.createCell(1).setCellValue(k.totalRevenue().doubleValue());
                kpiHead.createCell(2).setCellValue("Money Received (INR)");
                kpiHead.createCell(3).setCellValue(k.totalMoneyReceived().doubleValue());

                Row kpiRow2 = sheet.createRow(rowIdx++);
                kpiRow2.createCell(0).setCellValue("Total Expenses (INR)");
                kpiRow2.createCell(1).setCellValue(k.totalExpenses().doubleValue());
                kpiRow2.createCell(2).setCellValue("Available Cash Balance (INR)");
                kpiRow2.createCell(3).setCellValue(k.actualAvailableBalance().doubleValue());

                Row kpiRow3 = sheet.createRow(rowIdx++);
                kpiRow3.createCell(0).setCellValue("Pending Receivables (INR)");
                kpiRow3.createCell(1).setCellValue(k.pendingReceivables().doubleValue());
                kpiRow3.createCell(2).setCellValue("Net Profit / Loss (INR)");
                kpiRow3.createCell(3).setCellValue(k.signedNetProfitLoss().doubleValue());
                rowIdx++;
            }

            List<String> cols = report.columns();
            Row headerRow = sheet.createRow(rowIdx++);
            for (int c = 0; c < cols.size(); c++) {
                Cell cell = headerRow.createCell(c);
                cell.setCellValue(cols.get(c));
                cell.setCellStyle(headerStyle);
            }

            for (List<String> dataRow : report.rows()) {
                Row row = sheet.createRow(rowIdx++);
                for (int c = 0; c < dataRow.size(); c++) {
                    row.createCell(c).setCellValue(dataRow.get(c) != null ? dataRow.get(c) : "");
                }
            }

            for (int c = 0; c < Math.max(cols.size(), 4); c++) {
                sheet.autoSizeColumn(c);
            }
            workbook.write(out);
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate Excel financial report.", ex);
        }
    }

    public byte[] toPdf(FinanceReportResponse report) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4.rotate(), 28, 28, 32, 32);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(15, 23, 42));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(71, 85, 105));
            Font headFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);

            Paragraph title = new Paragraph(report.title(), titleFont);
            title.setSpacingAfter(4);
            doc.add(title);

            Paragraph meta = new Paragraph(
                    "Period: " + report.startDate() + " to " + report.endDate()
                            + " | Frequency: " + report.period() + " | Currency: INR",
                    subFont
            );
            meta.setSpacingAfter(12);
            doc.add(meta);

            FinanceKpisDto k = report.summary();
            if (k != null) {
                Paragraph summaryLine = new Paragraph(
                        String.format(
                                "Revenue: INR %s | Received: INR %s | Expenses: INR %s | Available Cash: INR %s | Net P&L: INR %s",
                                k.totalRevenue(), k.totalMoneyReceived(), k.totalExpenses(),
                                k.actualAvailableBalance(), k.signedNetProfitLoss()
                        ),
                        FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, new Color(30, 58, 138))
                );
                summaryLine.setSpacingAfter(12);
                doc.add(summaryLine);
            }

            List<String> cols = report.columns();
            PdfPTable table = new PdfPTable(Math.max(1, cols.size()));
            table.setWidthPercentage(100);

            for (String col : cols) {
                PdfPCell cell = new PdfPCell(new Phrase(col, headFont));
                cell.setBackgroundColor(new Color(15, 23, 42));
                cell.setPadding(6);
                cell.setHorizontalAlignment(Element.ALIGN_LEFT);
                table.addCell(cell);
            }

            if (report.rows().isEmpty()) {
                PdfPCell empty = new PdfPCell(new Phrase("No records found for the selected period.", cellFont));
                empty.setColspan(Math.max(1, cols.size()));
                empty.setPadding(8);
                table.addCell(empty);
            } else {
                for (List<String> row : report.rows()) {
                    for (String val : row) {
                        PdfPCell cell = new PdfPCell(new Phrase(val != null ? val : "", cellFont));
                        cell.setPadding(5);
                        table.addCell(cell);
                    }
                }
            }

            doc.add(table);
            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate PDF financial report.", ex);
        }
    }
}
