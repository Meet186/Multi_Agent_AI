import api from "../utils/axios"

const getCurrentuser = async ()=>{
    try {
        const {data} = await api.get("/api/me");
        console.log(data)
    } catch (error) {
        console.log(error);
    }
}

export default getCurrentuser