import {jsPDF} from "jspdf";
import autoTable from "jspdf-autotable";
import type {Row} from "../../models/Row.tsx";
import {defaultColumnOrder, columnHeaders} from "../../models/SheetsAtom.tsx";

function formatCell(row: Row, col: string): string {
    const value = row[col as keyof Row];
    if (col === 'attendees') return (row.attendees || []).join(', ');
    if (col === 'groupSubmission' || col === 'eksternCensur' || col === 'tilsyn') return value ? 'Ja' : 'Nej';
    if (value === undefined || value === null) return '';
    return String(value);
}

export function exportExamPlanToPdf(sheetName: string, rows: Row[], attendees: string[]) {
    const doc = new jsPDF();
    const pageHeight = doc.internal.pageSize.height;

    doc.setFontSize(14);
    doc.text('Fuld eksamensplan', 14, 15);
    autoTable(doc, {
        head: [defaultColumnOrder.map(col => columnHeaders[col] || col)],
        body: rows.map(row => defaultColumnOrder.map(col => formatCell(row, col))),
        startY: 20,
        styles: {fontSize: 7, cellPadding: 1.5},
        headStyles: {fillColor: [230, 230, 230], textColor: 20},
    });

    doc.addPage();
    let cursorY = 15;
    doc.setFontSize(14);
    doc.text('Individuelle eksamensplaner', 14, cursorY);
    cursorY += 10;

    for (const attendee of attendees) {
        const personRows = rows
            .filter(r => r.attendees.includes(attendee))
            .sort((a, b) => a.startDate.localeCompare(b.startDate));

        if (cursorY > pageHeight - 40) {
            doc.addPage();
            cursorY = 15;
        }

        doc.setFontSize(11);
        doc.text(attendee, 14, cursorY);
        cursorY += 4;

        if (personRows.length === 0) {
            doc.setFontSize(9);
            doc.text('Ingen eksamener', 14, cursorY + 4);
            cursorY += 12;
            continue;
        }

        autoTable(doc, {
            head: [['Eksamensnavn', 'Start', 'Slut', 'Klasse']],
            body: personRows.map(r => [r.examName, r.startDate, r.endDate, r.klasse || '']),
            startY: cursorY,
            styles: {fontSize: 8, cellPadding: 1.5},
            headStyles: {fillColor: [230, 230, 230], textColor: 20},
            margin: {left: 14},
        });
        cursorY = (doc as any).lastAutoTable.finalY + 10;
    }

    doc.save(`${sheetName}-eksamensplan.pdf`);
}
