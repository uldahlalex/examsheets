import {useSheet} from "../sheet/useSheet.ts";
import type {AttendeeProps} from "../../models/AttendeeProps.tsx";

function RoomItem(prop: AttendeeProps) {
    return (
        <div className="flex items-center gap-2 p-2 bg-base-100 rounded-lg">
            <input
                className="input input-bordered input-sm flex-1"
                value={prop.attendee}
                onChange={e => prop.setAttendee(e.target.value)}
            />
            <button
                className="btn btn-square btn-sm btn-error btn-outline"
                onClick={() => prop.onDelete()}
            >
                ×
            </button>
        </div>
    );
}

export function AllRooms(props: { sheet: string }) {
    const {rooms, setRooms} = useSheet(props.sheet);

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                {rooms.length === 0 ? (
                    <p className="text-sm text-base-content/50 text-center py-4">
                        Ingen lokaler tilføjet endnu
                    </p>
                ) : (
                    rooms.map(room => (
                        <RoomItem
                            key={room}
                            onDelete={() => {
                                setRooms(rooms.filter(r => r !== room));
                            }}
                            attendee={room}
                            setAttendee={(newRoom) => {
                                const duplicate = [...rooms];
                                const index = duplicate.findIndex(r => r === room);
                                duplicate[index] = newRoom;
                                setRooms(duplicate);
                            }}
                        />
                    ))
                )}
            </div>
            <div>
                <input
                    type="text"
                    placeholder="Tilføj lokale (tryk Enter)"
                    className="input input-bordered input-sm w-full"
                    onKeyDown={e => {
                        if (e.key === 'Enter' && e.currentTarget.value.trim() !== '') {
                            if (!rooms.includes(e.currentTarget.value.trim())) {
                                setRooms([...rooms, e.currentTarget.value.trim()]);
                            }
                            e.currentTarget.value = '';
                        }
                    }}
                />
            </div>
        </div>
    );
}
