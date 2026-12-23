/**
 * A file may state why it must stay whole with a comment that starts with the marker and a reason:
 * `// stowline:exempt <reason>` (`structure:exempt` is the older spelling). A mention elsewhere in a comment is not a marker.
 */
export const EXEMPT_MARKER = /^\s*(\/\/|\/\*+|\*)\s*(stowline|structure):exempt \S/m;
