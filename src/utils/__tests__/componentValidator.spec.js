import { describe, it, expect } from 'vitest'
import {
    validateComponentBounds,
    checkCollision,
    checkMinimumSpacing,
    validateComponentsAgainstExisting,
    validateRequiredFields,
    validateComponent
} from '../componentValidator'

describe('Component Validator', () => {
    const canvas = { width: 1200, height: 740 }

    describe('validateComponentBounds', () => {
        it('should pass validation for component within bounds', () => {
            const component = {
                style: { left: 0, top: 0, width: 200, height: 150 }
            }
            const result = validateComponentBounds(component, canvas)
            expect(result.isValid).toBe(true)
            expect(result.errors).toHaveLength(0)
        })

        it('should fail for negative left position', () => {
            const component = {
                style: { left: -10, top: 0, width: 200, height: 150 }
            }
            const result = validateComponentBounds(component, canvas)
            expect(result.isValid).toBe(false)
            expect(result.errors.some(e => e.includes('left'))).toBe(true)
        })

        it('should fail for negative top position', () => {
            const component = {
                style: { left: 0, top: -5, width: 200, height: 150 }
            }
            const result = validateComponentBounds(component, canvas)
            expect(result.isValid).toBe(false)
            expect(result.errors.some(e => e.includes('top'))).toBe(true)
        })

        it('should fail for component exceeding canvas width', () => {
            const component = {
                style: { left: 1100, top: 0, width: 200, height: 150 }
            }
            const result = validateComponentBounds(component, canvas)
            expect(result.isValid).toBe(false)
            expect(result.errors.some(e => e.includes('width'))).toBe(true)
        })

        it('should fail for component exceeding canvas height', () => {
            const component = {
                style: { left: 0, top: 650, width: 200, height: 150 }
            }
            const result = validateComponentBounds(component, canvas)
            expect(result.isValid).toBe(false)
            expect(result.errors.some(e => e.includes('height'))).toBe(true)
        })

        it('should handle missing style gracefully', () => {
            const component = {}
            const result = validateComponentBounds(component, canvas)
            expect(result.isValid).toBe(true)
        })
    })

    describe('checkCollision', () => {
        it('should detect overlapping components', () => {
            const comp1 = { style: { left: 0, top: 0, width: 300, height: 300 } }
            const comp2 = { style: { left: 200, top: 200, width: 300, height: 300 } }
            expect(checkCollision(comp1, comp2)).toBe(true)
        })

        it('should not detect collision for adjacent components', () => {
            const comp1 = { style: { left: 0, top: 0, width: 100, height: 100 } }
            const comp2 = { style: { left: 100, top: 0, width: 100, height: 100 } }
            expect(checkCollision(comp1, comp2)).toBe(false)
        })

        it('should not detect collision for separated components', () => {
            const comp1 = { style: { left: 0, top: 0, width: 100, height: 100 } }
            const comp2 = { style: { left: 200, top: 200, width: 100, height: 100 } }
            expect(checkCollision(comp1, comp2)).toBe(false)
        })

        it('should handle missing style gracefully', () => {
            const comp1 = {}
            const comp2 = { style: { left: 0, top: 0, width: 100, height: 100 } }
            expect(checkCollision(comp1, comp2)).toBe(true)
        })
    })

    describe('checkMinimumSpacing', () => {
        it('should pass for components with sufficient spacing', () => {
            const comp1 = { style: { left: 0, top: 0, width: 100, height: 100 } }
            const comp2 = { style: { left: 130, top: 0, width: 100, height: 100 } }
            expect(checkMinimumSpacing(comp1, comp2, 20)).toBe(true)
        })

        it('should fail for components with insufficient spacing', () => {
            const comp1 = { style: { left: 0, top: 0, width: 100, height: 100 } }
            const comp2 = { style: { left: 110, top: 0, width: 100, height: 100 } }
            expect(checkMinimumSpacing(comp1, comp2, 20)).toBe(false)
        })

        it('should fail for overlapping components', () => {
            const comp1 = { style: { left: 0, top: 0, width: 100, height: 100 } }
            const comp2 = { style: { left: 50, top: 50, width: 100, height: 100 } }
            expect(checkMinimumSpacing(comp1, comp2, 20)).toBe(false)
        })

        it('should check vertical spacing as well', () => {
            const comp1 = { style: { left: 0, top: 0, width: 100, height: 100 } }
            const comp2 = { style: { left: 0, top: 110, width: 100, height: 100 } }
            expect(checkMinimumSpacing(comp1, comp2, 20)).toBe(false)
        })
    })

    describe('validateComponentsAgainstExisting', () => {
        it('should validate multiple new components against existing ones', () => {
            const existing = [
                { id: '1', style: { left: 0, top: 0, width: 100, height: 100 } }
            ]
            const newComponents = [
                { id: '2', style: { left: 200, top: 200, width: 100, height: 100 } },
                { id: '3', style: { left: 400, top: 400, width: 100, height: 100 } }
            ]
            const results = validateComponentsAgainstExisting(newComponents, existing, canvas, 20)
            expect(results).toHaveLength(2)
            expect(results[0].isValid).toBe(true)
            expect(results[1].isValid).toBe(true)
        })

        it('should detect collision with existing components', () => {
            const existing = [
                { id: '1', label: 'Existing', style: { left: 0, top: 0, width: 100, height: 100 } }
            ]
            const newComponents = [
                { id: '2', label: 'New', style: { left: 50, top: 50, width: 100, height: 100 } }
            ]
            const results = validateComponentsAgainstExisting(newComponents, existing, canvas, 20)
            expect(results[0].isValid).toBe(false)
            expect(results[0].errors.some(e => e.includes('Overlap'))).toBe(true)
        })

        it('should detect collision between new components', () => {
            const newComponents = [
                { id: '1', style: { left: 0, top: 0, width: 100, height: 100 } },
                { id: '2', style: { left: 50, top: 50, width: 100, height: 100 } }
            ]
            const results = validateComponentsAgainstExisting(newComponents, [], canvas, 20)
            expect(results[1].isValid).toBe(false)
        })
    })

    describe('validateRequiredFields', () => {
        it('should pass for complete component', () => {
            const component = {
                component: 'VChart',
                label: 'Sales Chart',
                style: { left: 0, top: 0, width: 200, height: 150 }
            }
            const result = validateRequiredFields(component)
            expect(result.isValid).toBe(true)
        })

        it('should fail for missing component type', () => {
            const component = {
                label: 'Sales Chart',
                style: { left: 0, top: 0, width: 200, height: 150 }
            }
            const result = validateRequiredFields(component)
            expect(result.isValid).toBe(false)
            expect(result.errors.some(e => e.includes('component'))).toBe(true)
        })

        it('should validate VMap required fields', () => {
            const component = {
                component: 'VMap',
                label: 'Map',
                style: { left: 0, top: 0, width: 400, height: 400 },
                propValue: {
                    mapName: 'china',
                    center: [104.195397, 35.86166],
                    zoom: 1.2
                }
            }
            const result = validateRequiredFields(component)
            expect(result.isValid).toBe(true)
        })

        it('should fail for VMap missing mapName', () => {
            const component = {
                component: 'VMap',
                label: 'Map',
                style: { left: 0, top: 0, width: 400, height: 400 },
                propValue: {
                    center: [104.195397, 35.86166],
                    zoom: 1.2
                }
            }
            const result = validateRequiredFields(component)
            expect(result.isValid).toBe(false)
        })
    })

    describe('validateComponent', () => {
        it('should reject unknown component types', () => {
            const result = validateComponent({
                id: 'unknown',
                component: 'NotARealComponent',
                label: 'Invalid',
                style: { left: 0, top: 0, width: 100, height: 100 }
            })
            expect(result.isValid).toBe(false)
            expect(result.errors.some(e => e.includes('未知组件类型'))).toBe(true)
        })

        it('should reject rotations outside the canvas protocol range', () => {
            const result = validateComponent({
                id: 'rotated',
                component: 'VText',
                label: 'Invalid rotation',
                style: { left: 0, top: 0, width: 100, height: 100, rotate: 361 }
            })
            expect(result.isValid).toBe(false)
            expect(result.errors.some(e => e.includes('rotate'))).toBe(true)
        })

        it('should perform comprehensive validation', () => {
            const component = {
                id: '1',
                component: 'VChart',
                label: 'Sales Chart',
                style: { left: 0, top: 0, width: 200, height: 150 }
            }
            const existing = []
            const result = validateComponent(component, existing, canvas)
            expect(result.isValid).toBe(true)
            expect(result.errors).toHaveLength(0)
        })

        it('should detect multiple validation issues', () => {
            const component = {
                id: '1',
                component: 'VMap', // Missing required fields for VMap
                label: 'Map',
                style: { left: -10, top: 0, width: 1500, height: 150 } // Out of bounds
            }
            const result = validateComponent(component, [], canvas)
            expect(result.isValid).toBe(false)
            expect(result.errors.length).toBeGreaterThan(1)
        })
    })
})
