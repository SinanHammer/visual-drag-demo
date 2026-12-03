/**
 * JSON Repair Utilities
 * 
 * Attempts to repair and extract JSON from potentially malformed AI responses
 * Provides graceful degradation and error recovery
 */

/**
 * Extracts and repairs JSON from text
 * Attempts multiple strategies to recover valid JSON
 * @param {String} text - Text potentially containing JSON
 * @returns {Array|Object} Parsed JSON data
 * @throws {Error} If JSON cannot be extracted or repaired
 */
export const extractAndRepairJSON = (text) => {
    // Try direct parse first
    try {
        return JSON.parse(text)
    } catch {
        // Continue with repair attempts
    }

    // Try multiple patterns
    const patterns = [
        /\[[\s\S]*\]/, // Array
        /\{[\s\S]*\}/, // Object
        /\[\s*\{[\s\S]*\}\s*\]/, // Array of objects
    ]

    for (const pattern of patterns) {
        const match = text.match(pattern)
        if (match) {
            try {
                const extracted = match[0]
                // Try basic repairs
                let repaired = extracted
                .replace(/,\s*\]/g, ']') // Remove trailing commas in arrays
                .replace(/,\s*\}/g, '}') // Remove trailing commas in objects
                .replace(/:\s*,/g, ': null,') // Fix missing values
                
                return JSON.parse(repaired)
            } catch {
                // Continue trying other patterns
            }
        }
    }

    throw new Error('Unable to extract or repair JSON from response')
}

/**
 * Validates JSON structure for component array
 * @param {Any} data - Parsed JSON data to validate
 * @returns {Array} Array of component objects
 * @throws {Error} If data is not a valid component array
 */
export const validateComponentArray = (data) => {
    if (!Array.isArray(data)) {
        throw new Error('Generated content must be an array of components')
    }

    if (data.length === 0) {
        throw new Error('Generated array is empty')
    }

    // Basic structure validation
    for (let i = 0; i < data.length; i++) {
        const component = data[i]
        if (!component || typeof component !== 'object') {
            throw new Error(`Component at index ${i} is not a valid object`)
        }
    }

    return data
}

/**
 * Attempts to repair common JSON syntax errors in AI responses
 * @param {String} text - Raw text with potential syntax errors
 * @returns {String} Repaired JSON string
 */
export const repairCommonErrors = (text) => {
    let repaired = text

    // Fix single quotes to double quotes (careful not to break URLs)
    // This is a simplified approach - use cautiously
    repaired = repaired.replace(/:\s*'([^']*)'/g, ': "$1"')

    // Fix single-quoted property names (e.g. {'name': "x"} -> {"name": "x"})
    repaired = repaired.replace(/'([^']*)'(\s*:)/g, '"$1"$2')

    // Fix unquoted property names
    repaired = repaired.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)(\s*:)/g, '$1"$2"$3')

    // Remove trailing commas
    repaired = repaired.replace(/,(\s*[}\]])/g, '$1')

    // Fix missing colons between adjacent quoted strings.
    // Only fires when there is NO colon between the two strings, so valid
    // pairs like "key": "value" are left untouched (the previous greedy
    // ".*" version corrupted them into "key": : "value").
    repaired = repaired.replace(/("[^"\n]*")\s+(?="[^"\n]*")/g, '$1: ')

    return repaired
}

/**
 * Safe JSON parsing with detailed error information
 * @param {String} jsonString - JSON string to parse
 * @returns {Object} Parsed data or error information
 */
export const safeJSONParse = (jsonString) => {
    try {
        const data = JSON.parse(jsonString)
        return {
            success: true,
            data,
        }
    } catch (error) {
        // Provide helpful error position information
        const match = error.message.match(/position (\d+)/)
        const position = match ? parseInt(match[1]) : null

        return {
            success: false,
            error: error.message,
            position,
            snippet: position ? jsonString.substring(Math.max(0, position - 20), position + 20) : null,
        }
    }
}

/**
 * Intelligently extracts JSON from mixed content
 * Handles responses that mix natural language with JSON
 * @param {String} content - Content potentially containing JSON
 * @returns {Array|Object} Extracted JSON data
 * @throws {Error} If JSON cannot be extracted
 */
export const intelligentJSONExtract = (content) => {
    // 纯 JSON 文本（含空数组 [] 等正则覆盖不到的形态）直接解析，
    // 让下游语义守卫（如"必须是非空组件数组"）按计划钉住的路径生效。
    try {
        return JSON.parse(content)
    } catch {
        // Continue with pattern extraction
    }

    // Look for JSON array pattern
    const arrayMatch = content.match(/\[\s*\{[\s\S]*?\}\s*,*\s*\]/)
    if (arrayMatch) {
        try {
            return JSON.parse(arrayMatch[0])
        } catch (e) {
            // Try repair
            try {
                const repaired = repairCommonErrors(arrayMatch[0])
                return JSON.parse(repaired)
            } catch (repairError) {
                // Continue to next strategy
            }
        }
    }

    // Look for any JSON object
    const objMatch = content.match(/\{[\s\S]*?\}/)
    if (objMatch) {
        try {
            return JSON.parse(objMatch[0])
        } catch (e) {
            // Try repair
            try {
                const repaired = repairCommonErrors(objMatch[0])
                return JSON.parse(repaired)
            } catch (repairError) {
                // Continue to next strategy
            }
        }
    }

    throw new Error('No valid JSON found in response')
}
