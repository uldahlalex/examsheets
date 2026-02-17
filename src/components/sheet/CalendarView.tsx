import {useState} from "react";
import {parse, format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay} from "date-fns";
import {da} from "date-fns/locale";
import {formatStr} from "../../models/FormatStr.tsx";
import type {Row} from "../../models/Row.tsx";

interface CalendarViewProps {
    rows: Row[];
    blockedDates: { date: string; reason: string }[];
}

export function CalendarView({rows, blockedDates}: CalendarViewProps) {
    const [currentMonth, setCurrentMonth] = useState(() => {
        const dates = rows.map(r => parse(r.startDate, formatStr, new Date())).filter(d => !isNaN(d.getTime()));
        if (dates.length === 0) return new Date();
        dates.sort((a, b) => a.getTime() - b.getTime());
        return startOfMonth(dates[0]);
    });

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart, {weekStartsOn: 1});
    const calEnd = endOfWeek(monthEnd, {weekStartsOn: 1});

    const days: Date[] = [];
    let d = calStart;
    while (d <= calEnd) {
        days.push(d);
        d = addDays(d, 1);
    }

    const getExamsForDay = (day: Date): Row[] =>
        rows.filter(r => {
            const start = parse(r.startDate, formatStr, new Date());
            const end = parse(r.endDate, formatStr, new Date());
            const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
            const sDate = new Date(start.getFullYear(), start.getMonth(), start.getDate());
            const eDate = new Date(end.getFullYear(), end.getMonth(), end.getDate());
            return dayStart >= sDate && dayStart <= eDate;
        });

    const getBlockedForDay = (day: Date) =>
        blockedDates.filter(bd => {
            const [y, m, d] = bd.date.split('-').map(Number);
            return day.getFullYear() === y && day.getMonth() === m - 1 && day.getDate() === d;
        });

    const weekdays = ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn'];

    return (
        <div className="mt-4 p-4 bg-base-200 rounded-lg">
            <div className="flex items-center justify-between mb-4">
                <button className="btn btn-sm btn-ghost" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                    &larr;
                </button>
                <h3 className="font-semibold text-lg">
                    {format(currentMonth, 'MMMM yyyy', {locale: da})}
                </h3>
                <button className="btn btn-sm btn-ghost" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                    &rarr;
                </button>
            </div>
            <div className="grid grid-cols-7 gap-px bg-base-300 rounded-lg overflow-hidden">
                {weekdays.map(wd => (
                    <div key={wd} className="bg-base-100 p-2 text-center text-xs font-bold">{wd}</div>
                ))}
                {days.map(day => {
                    const exams = getExamsForDay(day);
                    const blocked = getBlockedForDay(day);
                    const inMonth = isSameMonth(day, currentMonth);
                    const isToday = isSameDay(day, new Date());
                    return (
                        <div
                            key={day.toISOString()}
                            className={`p-1 min-h-[80px] ${blocked.length > 0 ? 'bg-error/10' : 'bg-base-100'} ${!inMonth ? 'opacity-30' : ''} ${isToday ? 'ring-2 ring-primary ring-inset' : ''}`}
                        >
                            <div className="text-xs text-right mb-1">{day.getDate()}</div>
                            {blocked.map((bd, i) => (
                                <div key={i} className="text-xs bg-error/20 text-error rounded px-1 mb-0.5 truncate" title={bd.reason}>
                                    {bd.reason}
                                </div>
                            ))}
                            {exams.map(exam => (
                                <div key={exam.uid} className="text-xs bg-primary/20 text-primary rounded px-1 mb-0.5 truncate" title={`${exam.examName} (${exam.attendees.join(', ')})`}>
                                    {exam.examName || 'Unavngivet'}
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
