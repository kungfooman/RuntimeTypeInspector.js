class Tokenizer {
  
  /**
   * Loads a pre-trained tokenizer from the given `pretrained_model_name_or_path`. 
   * 
   * @param {string} pretrained_model_name_or_path The path to the pre-trained tokenizer.
   * @param {PretrainedTokenizerOptions} options Additional options for loading the tokenizer.
   * 
   * @throws {Error} Throws an error if the tokenizer.json or tokenizer_config.json files are not found in the `pretrained_model_name_or_path`.
   * @returns {Promise<PreTrainedTokenizer>} A new instance of the `PreTrainedTokenizer` class.
   */
  static async from_pretrained(pretrained_model_name_or_path, {
    progress_callback = inspectDefault(null, "PretrainedTokenizerOptions", ["progress_callback"], 'Tokenizer.from_pretrained', 'options'),
    config = inspectDefault(null, "PretrainedTokenizerOptions", ["config"], 'Tokenizer.from_pretrained', 'options'),
    cache_dir = inspectDefault(null, "PretrainedTokenizerOptions", ["cache_dir"], 'Tokenizer.from_pretrained', 'options'),
    local_files_only = inspectDefault(false, "PretrainedTokenizerOptions", ["local_files_only"], 'Tokenizer.from_pretrained', 'options'),
    revision = inspectDefault('main', "PretrainedTokenizerOptions", ["revision"], 'Tokenizer.from_pretrained', 'options'),
    legacy = inspectDefault(null, "PretrainedTokenizerOptions", ["legacy"], 'Tokenizer.from_pretrained', 'options'),
} = inspectDefault({}, "PretrainedTokenizerOptions", [], 'Tokenizer.from_pretrained', 'options')) {
    if (!inspectType(pretrained_model_name_or_path, "string", 'Tokenizer.from_pretrained', 'pretrained_model_name_or_path')) {
      youCanAddABreakpointHere();
    }
    if (arguments[1] !== undefined && !inspectType(arguments[1], "PretrainedTokenizerOptions", 'Tokenizer.from_pretrained', 'options')) {
      youCanAddABreakpointHere();
    }
    const info = await loadTokenizer(pretrained_model_name_or_path, {
      progress_callback,
      config,
      cache_dir,
      local_files_only,
      revision,
      legacy,
    });
    // @ts-ignore

    return new this(...info);
  }
}
registerClass(Tokenizer, 'Tokenizer');
