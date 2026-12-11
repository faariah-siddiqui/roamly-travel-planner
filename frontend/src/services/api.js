
import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  headers: {
    "Content-Type": "application/json"
  }
});

export const generateItinerary = async (travelPreferences) => {
  const response = await API.post(
    "/itinerary/generate",
    travelPreferences
  );

  return response.data;
};

export default API;
