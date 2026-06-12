import axios, {AxiosInstance} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AuthResponse, Building, DashboardData, Alert, SensorReadingsResponse} from '../types';

const BASE_URL = 'http://10.0.2.2:8000/api'; // 10.0.2.2 = localhost on Android emulator

const client: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {'Content-Type': 'application/json', Accept: 'application/json'},
});

client.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem('gs_auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      AsyncStorage.removeItem('gs_auth_token');
    }
    return Promise.reject(err);
  },
);

export const api = {
  auth: {
    async login(email: string, password: string): Promise<AuthResponse> {
      const {data} = await client.post<AuthResponse>('/auth/login', {email, password});
      await AsyncStorage.setItem('gs_auth_token', data.token);
      return data;
    },
    async logout(): Promise<void> {
      try {
        await client.post('/auth/logout');
      } finally {
        await AsyncStorage.removeItem('gs_auth_token');
      }
    },
    async getToken(): Promise<string | null> {
      return AsyncStorage.getItem('gs_auth_token');
    },
  },

  buildings: {
    async list(): Promise<Building[]> {
      const {data} = await client.get<Building[]>('/buildings');
      return data;
    },
  },

  dashboard: {
    async get(buildingId: number): Promise<DashboardData> {
      const {data} = await client.get<DashboardData>(`/buildings/${buildingId}/dashboard`);
      return data;
    },
  },

  alerts: {
    async list(): Promise<Alert[]> {
      const {data} = await client.get<Alert[]>('/alerts');
      return data;
    },
    async acknowledge(id: number): Promise<void> {
      await client.patch(`/alerts/${id}/acknowledge`);
    },
  },

  controls: {
    async execute(action: string, value: boolean, buildingId: number): Promise<void> {
      await client.post('/controls', {action, value, building_id: buildingId});
    },
  },

  sensors: {
    async readings(buildingId: number, sensorId: number): Promise<SensorReadingsResponse> {
      const {data} = await client.get<SensorReadingsResponse>(`/buildings/${buildingId}/sensors/${sensorId}/readings`);
      return data;
    },
  },
};
