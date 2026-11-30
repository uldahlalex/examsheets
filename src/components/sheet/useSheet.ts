import {useAtom} from "jotai";
import {SheetsAtom, defaultColumnOrder} from "../../models/SheetsAtom.tsx";
import type {Row} from "../../models/Row.tsx";
import type {ClassSchedule, Lesson, TimeSlot, Weekday} from "../../models/Schedule.tsx";


export function useSheet(sheet: string) {
    const [sheets, setSheets] = useAtom(SheetsAtom);

    const rows = sheets.find(s => s.name == sheet)?.rows || [];
    const attendees = sheets.find(s => s.name == sheet)?.assessors || [];
    const classes = sheets.find(s => s.name == sheet)?.classes || [];
    const blockedDates = sheets.find(s => s.name == sheet)?.blockedDates || [];
    const order = sheets.find(s => s.name == sheet)?.order || '';
    const groupBy = sheets.find(s => s.name == sheet)?.groupBy || '';
    const columnOrder = sheets.find(s => s.name == sheet)?.columnOrder || defaultColumnOrder;
    const columnWidths = sheets.find(s => s.name == sheet)?.columnWidths || {};
    const hiddenColumns = sheets.find(s => s.name == sheet)?.hiddenColumns || [];
    const rooms = sheets.find(s => s.name == sheet)?.rooms || [];
    const schedules = sheets.find(s => s.name == sheet)?.schedules || [];
    const notes = sheets.find(s => s.name == sheet)?.notes || '';
    const scheduleNotes = sheets.find(s => s.name == sheet)?.scheduleNotes || '';

    const setAttendees = (attendees: string[]) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        console.log(currentSheet)
        currentSheet.assessors = attendees;
        setSheets(duplicate)
    }

    const setClasses = (classes: string[]) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.classes = classes;
        setSheets(duplicate)
    }

    const setBlockedDates = (dates: { date: string; reason: string }[]) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.blockedDates = dates;
        setSheets(duplicate)
    }

    const setOrder = (value: string) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.order = value;
        setSheets(duplicate)
    }

    const setGroupBy = (value: string) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.groupBy = value;
        setSheets(duplicate)
    }

    const setColumnOrder = (value: string[]) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.columnOrder = value;
        setSheets(duplicate)
    }

    const setColumnWidths = (value: Record<string, number>) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.columnWidths = value;
        setSheets(duplicate)
    }

    const setHiddenColumns = (value: string[]) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.hiddenColumns = value;
        setSheets(duplicate)
    }

    const setRows = (rows: Row[]) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.rows = rows;
        setSheets(duplicate)
    }

    const setRooms = (rooms: string[]) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.rooms = rooms;
        setSheets(duplicate)
    }

    const setNotes = (notes: string) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.notes = notes;
        setSheets(duplicate)
    }

    const setScheduleNotes = (notes: string) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.scheduleNotes = notes;
        setSheets(duplicate)
    }

    const setSchedules = (schedules: ClassSchedule[]) => {
        const duplicate = [...sheets]
        const currentSheet = duplicate.find(s => s.name == sheet)!;
        currentSheet.schedules = schedules;
        setSheets(duplicate)
    }

    const setLesson = (klasse: string, day: Weekday, time: TimeSlot, lesson: Lesson | undefined) => {
        const duplicate = schedules.map(s => ({...s, cells: {...s.cells}}));
        let classSchedule = duplicate.find(s => s.klasse === klasse);
        if (!classSchedule) {
            classSchedule = {klasse, cells: {}};
            duplicate.push(classSchedule);
        }
        const dayCells = {...classSchedule.cells[time]};
        if (lesson) {
            dayCells[day] = lesson;
        } else {
            delete dayCells[day];
        }
        classSchedule.cells = {...classSchedule.cells, [time]: dayCells};
        setSchedules(duplicate);
    }

    const setKlasseCells = (klasse: string, cells: ClassSchedule['cells']) => {
        const duplicate = schedules.filter(s => s.klasse !== klasse);
        duplicate.push({klasse, cells});
        setSchedules(duplicate);
    }

    const moveLesson = (klasse: string, from: { day: Weekday, time: TimeSlot }, to: { day: Weekday, time: TimeSlot }) => {
        const duplicate = schedules.map(s => ({...s, cells: {...s.cells}}));
        const classSchedule = duplicate.find(s => s.klasse === klasse);
        const lesson = classSchedule?.cells[from.time]?.[from.day];
        if (!classSchedule || !lesson) return;

        const newCells = {...classSchedule.cells};
        const fromDayCells = {...newCells[from.time]};
        delete fromDayCells[from.day];
        newCells[from.time] = fromDayCells;
        newCells[to.time] = {...newCells[to.time], [to.day]: lesson};

        classSchedule.cells = newCells;
        setSchedules(duplicate);
    }

    return {rows, setRows, attendees, setAttendees, classes, setClasses, blockedDates, setBlockedDates, order, setOrder, groupBy, setGroupBy, columnOrder, setColumnOrder, columnWidths, setColumnWidths, hiddenColumns, setHiddenColumns, rooms, setRooms, notes, setNotes, scheduleNotes, setScheduleNotes, schedules, setSchedules, setLesson, setKlasseCells, moveLesson};
}