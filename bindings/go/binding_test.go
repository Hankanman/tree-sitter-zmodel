package tree_sitter_zmodel_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_zmodel "github.com/tree-sitter/tree-sitter-zmodel/bindings/go"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_zmodel.Language())
	if language == nil {
		t.Errorf("Error loading Zmodel grammar")
	}
}
