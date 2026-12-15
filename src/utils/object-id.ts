// Prisma lanza un error si recibe un ID con otro formato.
export const isObjectId = (value: string) => /^[a-f\d]{24}$/i.test(value);
