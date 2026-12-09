'use server';

import {prisma} from "@/lib/prisma";
import { publicProductWhere } from "@/lib/product-visibility";

export const getProductsPagination = async() => {
    try {
        const products = await prisma.product.findMany({
            include: {
                ProductImage: {
                    select: {
                        id: true,
                        url: true,
                        alt: true,
                    }
                }
            },
            where: {
                AND: [
                    { show: true },
                    { OR: [{ status: "active" }, { status: { isSet: false } }] },
                    publicProductWhere(),
                ],
            },
            orderBy: [
                {
                    createDate: 'desc',
                },
            ],
        })
    
        return products;
        
    } catch (error) {
        throw new Error(`No se pudo cargar los productos ${error}` );
    }
    

};
