import { mockService } from "./sportseeService/mockService";
import { apiService } from "./sportseeService/apiService";
import { getWeekBounds } from "../utils/dateHelpers";

function getSportseeService() {
  const source = import.meta.env.VITE_DATA_SOURCE;
  return source === "mock" ? mockService : apiService;
}

function getAuthToken() {
  return localStorage.getItem("authToken");
}

export async function dashboardLoader() {
  const sportseeService = getSportseeService();
  const authToken = getAuthToken();
  const { startWeek, endWeek } = getWeekBounds(new Date());

  const [user, runs] = await Promise.all([
    sportseeService.getUserProfile(authToken),
    sportseeService.getRunsByDateRange(authToken, startWeek, endWeek),
  ]);

  return { user, runs, currentWeekStart: startWeek, currentWeekEnd: endWeek };
}

export async function profileLoader() {
  const sportseeService = getSportseeService();
  const authToken = getAuthToken();
  const user = await sportseeService.getUserProfile(authToken);
  return { user };
}
