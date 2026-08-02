import {jsPDF} from "jspdf";
import autoTable from "jspdf-autotable";
import {breakSlot, splitTeachers, timeSlots, weekdayLabels, weekdays} from "../../models/Schedule.tsx";
import type {ClassSchedule, TimeSlot, Weekday} from "../../models/Schedule.tsx";

function formatEntries(entries: { label: string; room: string }[]): string {
    if (entries.length === 0) return '';
    return entries.map(e => e.room ? `${e.label}\n${e.room}` : e.label).join('\n');
}

function addGridPage(doc: jsPDF, title: string, cellsFor: (time: TimeSlot, day: Weekday) => string) {
    doc.setFontSize(14);
    doc.text(title, 14, 15);

    const head = ['Tid', ...weekdays.map(d => weekdayLabels[d])];
    const body = timeSlots.map(time => {
        if (time === breakSlot) {
            return [time, {content: 'Pause', colSpan: weekdays.length, styles: {halign: 'center' as const, textColor: 150}}];
        }
        return [time, ...weekdays.map(day => cellsFor(time, day))];
    });

    autoTable(doc, {
        head: [head],
        body,
        startY: 20,
        styles: {fontSize: 8, cellPadding: 2},
        headStyles: {fillColor: [230, 230, 230], textColor: 20},
    });
}

export function exportScheduleToPdf(sheetName: string, classes: string[], teachers: string[], schedules: ClassSchedule[]) {
    const doc = new jsPDF();
    let first = true;

    for (const klasse of classes) {
        if (!first) doc.addPage();
        first = false;
        const schedule = schedules.find(s => s.klasse === klasse);
        addGridPage(doc, klasse, (time, day) => {
            const lesson = schedule?.cells[time]?.[day];
            return lesson ? formatEntries([{label: `${lesson.teacher} ${lesson.subject}`, room: lesson.room}]) : '';
        });
    }

    for (const teacher of teachers) {
        if (!first) doc.addPage();
        first = false;
        addGridPage(doc, `Individuelt skema: ${teacher}`, (time, day) => {
            const entries = schedules
                .filter(s => splitTeachers(s.cells[time]?.[day]?.teacher || '').includes(teacher))
                .map(s => ({label: `${s.klasse} ${s.cells[time]![day]!.subject}`, room: s.cells[time]![day]!.room}));
            return formatEntries(entries);
        });
    }

    doc.save(`${sheetName}-skema.pdf`);
}
