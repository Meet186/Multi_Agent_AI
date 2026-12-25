import { useEffect } from "react";
import Home from "./pages/home";
import api from "./utils/axios";
import getCurrentuser from "./features/getCurrentUser";
import { useDispatch } from "react-redux";
import { setUserData } from "./redux/userSlice";
export const App = () => {

 const dispatch = useDispatch(); 
 useEffect(()=>{
    const getuser = async ()=>{
     const data = await getCurrentuser()
      dispatch(setUserData(data))
    }
    getuser()
    },[])

  return (
   
  <>
  <Home/>
  </>
  )
}
