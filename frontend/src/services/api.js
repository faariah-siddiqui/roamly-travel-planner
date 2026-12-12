
import axios from "axios";

const API = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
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
