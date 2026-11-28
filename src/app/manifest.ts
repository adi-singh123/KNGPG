import type {MetadataRoute} from "next";
export default function manifest():MetadataRoute.Manifest {
 return {
  id:"/",
  name:"KNG PG Manager",
  short_name:"KNG",
  description:"Manage KNG PG residents, rooms, and rent.",
  start_url:"/dashboard",
  scope:"/",
  display:"standalone",
  background_color:"#f7f8fb",
  theme_color:"#202d4a",
  icons:[
   {src:"/icons/kng-192.png",sizes:"192x192",type:"image/png",purpose:"any"},
   {src:"/icons/kng-192.png",sizes:"192x192",type:"image/png",purpose:"maskable"},
   {src:"/icons/kng-512.png",sizes:"512x512",type:"image/png",purpose:"any"},
   {src:"/icons/kng-512.png",sizes:"512x512",type:"image/png",purpose:"maskable"},
  ],
 };
}
