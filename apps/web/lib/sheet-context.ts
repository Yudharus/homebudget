'use client'
import { createContext, useContext } from 'react'

/** true bila komponen berada di dalam bottom sheet (Vaul), agar sheet anak memakai NestedRoot. */
export const SheetContext = createContext(false)
export const useInSheet = () => useContext(SheetContext)
