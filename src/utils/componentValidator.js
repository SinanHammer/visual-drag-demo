/**
 * Component Validation Utilities
 * 
 * Validates component configurations against canvas constraints and existing components
 * Ensures components don't overlap, exceed boundaries, or violate spacing requirements
 */

/**
 * Validates component bounds against canvas dimensions
 * @param {Object} component - Component to validate
 * @param {Object} canvas - Canvas configuration with width and height
 * @returns {Object} Validation result with isValid flag and errors array
 */
export const validateComponentBounds = (component, canvas) => {
    const { left = 0, top = 0, width = 200, height = 150 } = component.style || {}
    
    const errors = []
    
    // Check left boundary
    if (left < 0) {
        errors.push(`Component left position (${left}) cannot be negative`)
    }
    
    // Check top boundary
    if (top < 0) {
        errors.push(`Component top position (${top}) cannot be negative`)
    }
    
    // Check right boundary
    if (left + width > canvas.width) {
        errors.push(`Component exceeds canvas width: ${left} + ${width} > ${canvas.width}`)
    }
    
    // Check bottom boundary
    if (top + height > canvas.height) {
        errors.push(`Component exceeds canvas height: ${top} + ${height} > ${canvas.height}`)
    }
    
    return {
        isValid: errors.length === 0,
        errors,
        componentInfo: { left, top, width, height }
    }
}

/**
 * Checks if two components overlap
 * @param {Object} component1 - First component
 * @param {Object} component2 - Second component
 * @returns {Boolean} True if components overlap, false otherwise
 */
export const checkCollision = (component1, component2) => {
    const c1 = component1.style
    const c2 = component2.style
    
    const left1 = c1?.left || 0
    const top1 = c1?.top || 0
    const right1 = left1 + (c1?.width || 200)
    const bottom1 = top1 + (c1?.height || 150)
    
    const left2 = c2?.left || 0
    const top2 = c2?.top || 0
    const right2 = left2 + (c2?.width || 200)
    const bottom2 = top2 + (c2?.height || 150)
    
    // Check if rectangles overlap
    // No overlap if: right1 < left2 OR right2 < left1 OR bottom1 < top2 OR bottom2 < top1
    return !(right1 < left2 || right2 < left1 || bottom1 < top2 || bottom2 < top1)
}

/**
 * Checks if two components maintain minimum spacing
 * @param {Object} component1 - First component
 * @param {Object} component2 - Second component
 * @param {Number} minSpacing - Minimum spacing in pixels (default: 20)
 * @returns {Boolean} True if spacing is sufficient, false otherwise
 */
export const checkMinimumSpacing = (component1, component2, minSpacing = 20) => {
    const c1 = component1.style
    const c2 = component2.style
    
    const left1 = c1?.left || 0
    const top1 = c1?.top || 0
    const right1 = left1 + (c1?.width || 200)
    const bottom1 = top1 + (c1?.height || 150)
    
    const left2 = c2?.left || 0
    const top2 = c2?.top || 0
    const right2 = left2 + (c2?.width || 200)
    const bottom2 = top2 + (c2?.height || 150)
    
    // Check horizontal spacing
    let horizontalGap = Infinity
    if (right1 <= left2) {
        horizontalGap = left2 - right1
    } else if (right2 <= left1) {
        horizontalGap = left1 - right2
    } else {
        horizontalGap = 0 // Overlapping
    }
    
    // Check vertical spacing
    let verticalGap = Infinity
    if (bottom1 <= top2) {
        verticalGap = top2 - bottom1
    } else if (bottom2 <= top1) {
        verticalGap = top1 - bottom2
    } else {
        verticalGap = 0 // Overlapping
    }
    
    const minGap = Math.min(horizontalGap, verticalGap)
    return minGap >= minSpacing
}

/**
 * Validates new components against existing components and canvas constraints
 * @param {Array} newComponents - Array of new components to validate
 * @param {Array} existingComponents - Array of existing components on canvas
 * @param {Object} canvas - Canvas configuration with width and height
 * @param {Number} minSpacing - Minimum spacing requirement (default: 20)
 * @returns {Array} Array of validation results for each component
 */
export const validateComponentsAgainstExisting = (
    newComponents,
    existingComponents,
    canvas,
    minSpacing = 20
) => {
    const validationResults = []
    
    for (let i = 0; i < newComponents.length; i++) {
        const component = newComponents[i]
        const result = {
            index: i,
            componentId: component.id,
            isValid: true,
            errors: []
        }
        
        // Check bounds
        const boundsCheck = validateComponentBounds(component, canvas)
        if (!boundsCheck.isValid) {
            result.isValid = false
            result.errors.push(...boundsCheck.errors)
        }
        
        // Check collision with existing components
        for (const existing of existingComponents) {
            if (checkCollision(component, existing)) {
                result.isValid = false
                result.errors.push(`Overlaps with component: ${existing.label || existing.component}`)
            }
            
            if (!checkMinimumSpacing(component, existing, minSpacing)) {
                result.isValid = false
                result.errors.push(
                    `Less than ${minSpacing}px spacing from: ${existing.label || existing.component}`
                )
            }
        }
        
        // Check collision with other new components
        for (let j = i + 1; j < newComponents.length; j++) {
            if (checkCollision(component, newComponents[j])) {
                result.isValid = false
                result.errors.push(`Overlaps with generated component ${j}`)
            }
        }
        
        validationResults.push(result)
    }
    
    return validationResults
}

/**
 * Validates that a component has all required fields
 * Performs component-specific field validation
 * @param {Object} component - Component to validate
 * @returns {Object} Validation result with isValid flag and errors array
 */
export const validateRequiredFields = (component) => {
    const errors = []
    
    // All components need these
    if (!component.component) errors.push('Missing component type')
    if (!component.label) errors.push('Missing label')
    if (!component.style) errors.push('Missing style object')
    
    // Component-specific validations
    switch (component.component) {
        case 'VMap':
            if (!component.propValue?.mapName) errors.push('VMap: Missing mapName')
            if (!Array.isArray(component.propValue?.center)) errors.push('VMap: Missing center coordinates')
            if (!component.propValue?.zoom) errors.push('VMap: Missing zoom level')
            break
        case 'VHeatmap':
            if (!Array.isArray(component.propValue?.data)) errors.push('VHeatmap: Missing data array')
            break
        case 'VFlowMap':
            if (!component.propValue?.lines && !component.propValue?.points) {
                errors.push('VFlowMap: Missing lines or points')
            }
            break
        case 'VChart':
            if (!component.propValue?.type) errors.push('VChart: Missing chart type')
            break
    }
    
    return {
        isValid: errors.length === 0,
        errors
    }
}

/**
 * Validates all aspects of a component
 * Combines bounds, field, and collision validation
 * @param {Object} component - Component to validate
 * @param {Array} existingComponents - Existing components on canvas
 * @param {Object} canvas - Canvas configuration
 * @param {Number} minSpacing - Minimum spacing requirement
 * @returns {Object} Comprehensive validation result
 */
export const validateComponent = (
    component,
    existingComponents = [],
    canvas = { width: 1200, height: 740 },
    minSpacing = 20
) => {
    const result = {
        componentId: component.id,
        isValid: true,
        errors: [],
        warnings: []
    }
    
    // Check required fields
    const fieldCheck = validateRequiredFields(component)
    if (!fieldCheck.isValid) {
        result.isValid = false
        result.errors.push(...fieldCheck.errors)
    }
    
    // Check bounds
    const boundsCheck = validateComponentBounds(component, canvas)
    if (!boundsCheck.isValid) {
        result.isValid = false
        result.errors.push(...boundsCheck.errors)
    }
    
    // Check collision and spacing
    for (const existing of existingComponents) {
        if (checkCollision(component, existing)) {
            result.isValid = false
            result.errors.push(`Overlaps with: ${existing.label || existing.component}`)
        }
        
        if (!checkMinimumSpacing(component, existing, minSpacing)) {
            result.isValid = false
            result.errors.push(
                `Less than ${minSpacing}px spacing from: ${existing.label || existing.component}`
            )
        }
    }
    
    return result
}
