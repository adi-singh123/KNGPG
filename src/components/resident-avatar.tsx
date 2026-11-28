import {initials} from "@/lib/format";
export function ResidentAvatar({name,photoId}:{name:string;photoId?:string|null}){
 if(photoId)return <img className="person-avatar person-avatar-photo" src={"/api/documents/"+photoId} alt={name+" photo"} loading="lazy" decoding="async"/>;
 return <span className="person-avatar" aria-hidden="true">{initials(name)}</span>;
}
