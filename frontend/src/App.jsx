import { useEffect } from "react";
import Home from "./pages/home";
import api from "./utils/axios";
import getCurrentuser from "./features/getCurrentUser";
export const App = () => {
 useEffect(()=>{
    const getuser = async ()=>{
      await getCurrentuser()
    }
    getuser()
    },[])

  return (
   
  <>
  <Home/>
  </>
  )
}
