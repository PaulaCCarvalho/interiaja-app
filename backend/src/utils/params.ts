// backend/src/utils/params.ts
export function getStringParam(param: unknown): string {
    if (!param) return "";
    
    // Se for array, pega o primeiro elemento
    if (Array.isArray(param)) {
      const first = param[0];
      return typeof first === 'string' ? first : "";
    }
    
    // Se for string, retorna
    if (typeof param === 'string') return param;
    
    // Se for objeto, converte para string
    if (typeof param === 'object') {
      return JSON.stringify(param);
    }
    
    return "";
  }
  
  export function getRequiredStringParam(
    param: unknown,
    name: string,
  ): string {
    const value = getStringParam(param);
    if (!value) {
      throw new Error(`${name} is required`);
    }
    return value;
  }
  
  export function getQueryParam(
    param: unknown,
    defaultValue?: string,
  ): string | undefined {
    const value = getStringParam(param);
    return value || defaultValue;
  }
  
  export function getNumberParam(
    param: unknown,
    defaultValue?: number,
  ): number | undefined {
    const value = getStringParam(param);
    if (!value) return defaultValue;
    const num = parseInt(value, 10);
    return isNaN(num) ? defaultValue : num;
  }
  
  export function getBooleanParam(
    param: unknown,
    defaultValue?: boolean,
  ): boolean | undefined {
    const value = getStringParam(param);
    if (!value) return defaultValue;
    return value === 'true' || value === '1' || value === 'yes';
  }