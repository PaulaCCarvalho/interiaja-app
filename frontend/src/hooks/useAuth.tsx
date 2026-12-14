import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authService } from "../services/authService";
import type {
  LoginData,
  RegisterData,
  GoogleAuthData,
  AxiosError,
} from "../types/auth";
import { useNavigate } from "react-router-dom";

export const authKeys = {
  all: ["auth"] as const,
  profile: () => [...authKeys.all, "profile"] as const,
};

const useToken = () => {
  const setTokens = (tokens: { accessToken: string; refreshToken: string }) => {
    localStorage.setItem("accessToken", tokens.accessToken);
    localStorage.setItem("refreshToken", tokens.refreshToken);
  };

  const getTokens = () => ({
    accessToken: localStorage.getItem("accessToken"),
    refreshToken: localStorage.getItem("refreshToken"),
  });

  const clearTokens = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
  };

  return { setTokens, getTokens, clearTokens };
};

export const useAuth = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { setTokens, getTokens, clearTokens } = useToken();

  const profileQuery = useQuery({
    queryKey: authKeys.profile(),
    queryFn: authService.getProfile,
    enabled: !!getTokens().accessToken,
    retry: (failureCount, error: AxiosError) => {
      if (error?.response?.status === 401) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const registerMutation = useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      setTokens(data.tokens);
      queryClient.setQueryData(authKeys.profile(), { user: data.user });
    },
  });

  const loginMutation = useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      setTokens(data.tokens);
      queryClient.setQueryData(authKeys.profile(), { user: data.user });
    },
  });

  const googleAuthMutation = useMutation({
    mutationFn: authService.googleAuth,
    onSuccess: (data) => {
      setTokens(data.tokens);
      queryClient.setQueryData(authKeys.profile(), { user: data.user });
    },
  });

  const refreshTokenMutation = useMutation({
    mutationFn: authService.refreshToken,
    onSuccess: (data) => {
      setTokens(data.tokens);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      clearTokens();
      queryClient.removeQueries({ queryKey: authKeys.all });
      navigate("/login");
    },
    onError: () => {
      clearTokens();
      queryClient.removeQueries({ queryKey: authKeys.all });
      navigate("/login");
    },
  });

  const login = async (data: LoginData) => {
    return loginMutation.mutateAsync(data);
  };

  const register = async (data: RegisterData) => {
    return registerMutation.mutateAsync(data);
  };

  const googleAuth = async (data: GoogleAuthData) => {
    return googleAuthMutation.mutateAsync(data);
  };

  const logout = async () => {
    return logoutMutation.mutateAsync();
  };

  const refreshToken = async (token: string) => {
    return refreshTokenMutation.mutateAsync(token);
  };

  return {
    user: profileQuery.data?.user,
    profile: profileQuery.data,

    isLoading: profileQuery.isLoading,
    isLoggingIn: loginMutation.isPending,
    isRegistering: registerMutation.isPending,
    isLoggingOut: logoutMutation.isPending,

    error: profileQuery.error as AxiosError | null,
    loginError: loginMutation.error as AxiosError | null,
    registerError: registerMutation.error as AxiosError | null,

    login,
    register,
    googleAuth,
    logout,
    refreshToken,

    isLoggedIn: !!profileQuery.data?.user && !profileQuery.error,

    refetchProfile: profileQuery.refetch,
  };
};

export { useGoogleAuth } from "./useGoogleAuth";
