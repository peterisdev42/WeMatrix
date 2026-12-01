interface Recursive { readonly next?: Recursive; label: string }
type Polymorphic<T> = T extends string ? T : number
interface Base { readonly name?: string }
interface SameIdentifier { inherited(): string }
interface ShapeExtra { extra: number }
interface SDKCreate extends Base {
    choice: Visibility;
    nesting?: { readonly index: Record<string, number>; tuple: readonly [number, string?, ...boolean[]] };
    nullable: null | undefined | 'fixed';
    open?: 'known' | string;
    recursive?: Recursive;
    folded?: Polymorphic<unknown>;
    complex?: <T>(value: T) => Polymorphic<T>;
    external?: Date;
    intersect: { flag: true } & ShapeExtra;
}
export { SDKCreate as ICreateRoomOpts }
export declare enum Visibility { Public = 'public', Private = 'private' }
export declare enum EventType { Name = 'm.room.name', Alias = Name, Number = 17 }
export declare enum ClientEvent { Notice = 'Room.name' }
export declare interface StateEvents { [EventType.Name]: { name: string } }
export declare interface TimelineEvents { [EventType.Alias]: { name: string } }
export declare class MatrixClient implements SameIdentifier {
    createRoom(options: SDKCreate): Promise<{ room_id: string }>;
    invite(id: string): Promise<void>;
    invite(id: number): Promise<void>;
    private secret();
    protected inheritedPrivate(): void;
    static admin(): void;
    inherited(): string;
}
export declare const GlobalOne: string
