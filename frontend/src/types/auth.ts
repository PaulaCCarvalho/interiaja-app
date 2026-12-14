export interface User {
    id: string;
    email: string;
    name: string;
    avatar?: string;
    role: string;
    provider: string;
    lastLoginAt?: string;
    createdAt: string;
    updatedAt: string;
  }
  
  export interface AuthResponse {
    user: User;
    tokens: {
      accessToken: string;
      refreshToken: string;
    };
  }
  
  export interface LoginData {
    email: string;
    password: string;
  }
  
  export interface RegisterData {
    email: string;
    name: string;
    password: string;
  }
  
  export interface GoogleAuthData {
    idToken: string;
  }
  
  export interface ApiError {
    error: string;
  }
  
  export interface AxiosError {
    response?: {
      data: {
        error: string;
      };
      status: number;
    };
    message: string;
  }