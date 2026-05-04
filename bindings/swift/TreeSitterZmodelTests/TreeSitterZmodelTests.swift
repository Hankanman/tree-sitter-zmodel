import XCTest
import SwiftTreeSitter
import TreeSitterZmodel

final class TreeSitterZmodelTests: XCTestCase {
    func testCanLoadGrammar() throws {
        let parser = Parser()
        let language = Language(language: tree_sitter_zmodel())
        XCTAssertNoThrow(try parser.setLanguage(language),
                         "Error loading Zmodel grammar")
    }
}
