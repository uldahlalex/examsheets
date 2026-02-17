import {useAtom} from "jotai";
import {SheetsAtom, defaultColumnOrder} from "../../models/SheetsAtom.tsx";
import type {Row} from "../../models/Row.tsx";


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
    return {rows, setRows, attendees, setAttendees, classes, setClasses, blockedDates, setBlockedDates, order, setOrder, groupBy, setGroupBy, columnOrder, setColumnOrder, columnWidths, setColumnWidths, hiddenColumns, setHiddenColumns};
}