from unittest import TestCase

import tree_sitter, tree_sitter_zmodel


class TestLanguage(TestCase):
    def test_can_load_grammar(self):
        try:
            tree_sitter.Language(tree_sitter_zmodel.language())
        except Exception:
            self.fail("Error loading Zmodel grammar")
