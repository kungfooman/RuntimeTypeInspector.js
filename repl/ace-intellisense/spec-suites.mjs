// Runs every lib spec in this folder: each spec exports `tests`, an array of
// sync functions returning boolean, mirroring the repo suite style. Async
// specs are awaited so promise returning tests count as well.
import {tests as annotationInfoTests} from './lib/annotationInfo.spec.js';
import {tests as argumentIndexAtOffsetTests} from './lib/argumentIndexAtOffset.spec.js';
import {tests as callExpressionAtCalleeTests} from './lib/callExpressionAtCallee.spec.js';
import {tests as callOverloadRowsTests} from './lib/callOverloadRows.spec.js';
import {tests as callShapeTreeTests} from './lib/callShapeTree.spec.js';
import {tests as completionDocHtmlTests} from './lib/completionDocHtml.spec.js';
import {tests as completionsAtOffsetTests} from './lib/completionsAtOffset.spec.js';
import {tests as createLanguageServiceHostTests} from './lib/createLanguageServiceHost.spec.js';
import {tests as deepestNodeAtPositionTests} from './lib/deepestNodeAtPosition.spec.js';
import {tests as digDeclarationTests} from './lib/digDeclaration.spec.js';
import {tests as digTrailTests} from './lib/digTrail.spec.js';
import {tests as editorLanguageTests} from './lib/editorLanguage.spec.js';
import {tests as enclosingCallExpressionTests} from './lib/enclosingCallExpression.spec.js';
import {tests as escapeHtmlTests} from './lib/escapeHtml.spec.js';
import {tests as expandedTypeStringTests} from './lib/expandedTypeString.spec.js';
import {tests as fetchRealLibFilesTests} from './lib/fetchRealLibFiles.spec.js';
import {tests as filePickerEntriesTests} from './lib/filePickerEntries.spec.js';
import {tests as aliasMemberInfoTests} from './lib/aliasMemberInfo.spec.js';
import {tests as boxTokensTests} from './lib/boxTokens.spec.js';
import {tests as syntaxRowsTests} from './lib/syntaxRows.spec.js';
import {tests as abstractGenericInfoTests} from './lib/abstractGenericInfo.spec.js';
import {tests as abstractGenericArgsTests} from './lib/abstractGenericArgs.spec.js';
import {tests as abstractHeaderTokensTests} from './lib/abstractHeaderTokens.spec.js';
import {tests as signatureBoxesTests} from './lib/signatureBoxes.spec.js';
import {tests as filledGenericArgsTests} from './lib/filledGenericArgs.spec.js';
import {tests as genericTargetInfoTests} from './lib/genericTargetInfo.spec.js';
import {tests as headerTokensTests} from './lib/headerTokens.spec.js';
import {tests as abstractReferenceEntryTests} from './lib/abstractReferenceEntry.spec.js';
import {tests as previewSymbolTests} from './lib/previewSymbol.spec.js';
import {tests as holderSymbolAtPositionTests} from './lib/holderSymbolAtPosition.spec.js';
import {tests as hoverTypeAtPositionTests} from './lib/hoverTypeAtPosition.spec.js';
import {tests as isReadonlyArrayTypeTests} from './lib/isReadonlyArrayType.spec.js';
import {tests as offsetToRowColumnTests} from './lib/offsetToRowColumn.spec.js';
import {tests as propertyDigEntryTests} from './lib/propertyDigEntry.spec.js';
import {tests as resolveCodePathTests} from './lib/resolveCodePath.spec.js';
import {tests as rowColumnToOffsetTests} from './lib/rowColumnToOffset.spec.js';
import {tests as offsetUnderPointerTests} from './lib/offsetUnderPointer.spec.js';
import {tests as spanCoversTests} from './lib/spanCovers.spec.js';
import {tests as typeReferenceAtNameTests} from './lib/typeReferenceAtName.spec.js';
import {tests as typeShapeTreeTests} from './lib/typeShapeTree.spec.js';
import {tests as writtenGenericInfoTests} from './lib/writtenGenericInfo.spec.js';
import {tests as declarationParamsTests} from './lib/declarationParams.spec.js';
import {tests as abstractEntryTests} from './lib/abstractEntry.spec.js';
import {tests as keyofAliasInfoTests} from './lib/keyofAliasInfo.spec.js';
import {tests as aliasWrittenReferenceTests} from './lib/aliasWrittenReference.spec.js';
import {tests as isPlainAliasTests} from './lib/isPlainAlias.spec.js';
import {tests as developedAliasTokensTests} from './lib/developedAliasTokens.spec.js';
import {tests as boxPathTests} from './lib/boxPath.spec.js';
import {tests as typedefTypeParametersTests} from './lib/typedefTypeParameters.spec.js';
import {tests as typedefWrittenTypeTests} from './lib/typedefWrittenType.spec.js';
import {tests as probeAliasTextTests} from './lib/probeAliasText.spec.js';
import {tests as probeTypeNodeTests} from './lib/probeTypeNode.spec.js';
import {tests as effectiveConstraintNodeTests} from './lib/effectiveConstraintNode.spec.js';
import {tests as isDevelopableTests} from './lib/isDevelopable.spec.js';
import {tests as scopeParamsInTests} from './lib/scopeParamsIn.spec.js';
import {tests as scopeAliasTextTests} from './lib/scopeAliasText.spec.js';
import {tests as boxScopeProbeTests} from './lib/boxScopeProbe.spec.js';
import {tests as memberSpellingsTests} from './lib/memberSpellings.spec.js';
import {tests as signatureTokensTests} from './lib/signatureTokens.spec.js';
import {tests as unionDisplayMembersTests} from './lib/unionDisplayMembers.spec.js';
import {tests as unionTokensTests} from './lib/unionTokens.spec.js';
import {tests as postfixTypeTokensTests} from './lib/postfixTypeTokens.spec.js';
import {tests as tupleTokensTests} from './lib/tupleTokens.spec.js';
import {tests as objectTokensTests} from './lib/objectTokens.spec.js';
import {tests as isFunctionShapeTests} from './lib/isFunctionShape.spec.js';
import {tests as postfixNeedsParensTests} from './lib/postfixNeedsParens.spec.js';
import {tests as rejectedAnnotationTests} from './lib/rejectedAnnotation.spec.js';
import {tests as diagnosticsWithinTests} from './lib/diagnosticsWithin.spec.js';
import {tests as annotatedReferenceTests} from './lib/annotatedReference.spec.js';
import {tests as foldRegionsTests} from './lib/foldRegions.spec.js';
import {tests as foldTokensTests} from './lib/foldTokens.spec.js';
import {tests as problemsAtOffsetTests} from './lib/problemsAtOffset.spec.js';
import {tests as hoverCardTests} from './lib/hoverCard.spec.js';
import {tests as attachCompletionsTests} from './lib/attachCompletions.spec.js';
import {tests as attachDiagnosticsTests} from './lib/attachDiagnostics.spec.js';
import {tests as attachTypeExplorerTests} from './lib/attachTypeExplorer.spec.js';
import {tests as fetchModuleGraphTests} from './lib/fetchModuleGraph.spec.js';
import {tests as withFileTextTests} from './lib/withFileText.spec.js';
import {tests as docCommentTriggerTests} from './lib/docCommentTrigger.spec.js';
import {tests as functionAfterOffsetTests} from './lib/functionAfterOffset.spec.js';
import {tests as usageTypeOfParameterTests} from './lib/usageTypeOfParameter.spec.js';
import {tests as docCommentTemplateTests} from './lib/docCommentTemplate.spec.js';
import {tests as attachDocCommentsTests} from './lib/attachDocComments.spec.js';
import {tests as appendCardTokenTests} from './lib/appendCardToken.spec.js';
import {tests as attachHoverCardTests} from './lib/attachHoverCard.spec.js';
import {tests as dragByGripTests} from './lib/dragByGrip.spec.js';
import {tests as renderHoverCardTests} from './lib/renderHoverCard.spec.js';
import {tests as syncedLanguageServiceTests} from './lib/syncedLanguageService.spec.js';
import {tests as editorHoverTests} from './editorHover.spec.js';
import {tests as editorDigTests} from './editorDig.spec.js';
const suites = [
  ['aliasMemberInfo', aliasMemberInfoTests],
  ['annotationInfo', annotationInfoTests],
  ['argumentIndexAtOffset', argumentIndexAtOffsetTests],
  ['callExpressionAtCallee', callExpressionAtCalleeTests],
  ['callOverloadRows', callOverloadRowsTests],
  ['callShapeTree', callShapeTreeTests],
  ['completionDocHtml', completionDocHtmlTests],
  ['completionsAtOffset', completionsAtOffsetTests],
  ['createLanguageServiceHost', createLanguageServiceHostTests],
  ['deepestNodeAtPosition', deepestNodeAtPositionTests],
  ['digDeclaration', digDeclarationTests],
  ['digTrail', digTrailTests],
  ['editorLanguage', editorLanguageTests],
  ['enclosingCallExpression', enclosingCallExpressionTests],
  ['escapeHtml', escapeHtmlTests],
  ['expandedTypeString', expandedTypeStringTests],
  ['fetchRealLibFiles', fetchRealLibFilesTests],
  ['filePickerEntries', filePickerEntriesTests],
  ['boxTokens', boxTokensTests],
  ['syntaxRows', syntaxRowsTests],
  ['abstractGenericInfo', abstractGenericInfoTests],
  ['abstractGenericArgs', abstractGenericArgsTests],
  ['abstractHeaderTokens', abstractHeaderTokensTests],
  ['signatureBoxes', signatureBoxesTests],
  ['filledGenericArgs', filledGenericArgsTests],
  ['genericTargetInfo', genericTargetInfoTests],
  ['headerTokens', headerTokensTests],
  ['abstractReferenceEntry', abstractReferenceEntryTests],
  ['holderSymbolAtPosition', holderSymbolAtPositionTests],
  ['previewSymbol', previewSymbolTests],
  ['hoverTypeAtPosition', hoverTypeAtPositionTests],
  ['isReadonlyArrayType', isReadonlyArrayTypeTests],
  ['offsetToRowColumn', offsetToRowColumnTests],
  ['propertyDigEntry', propertyDigEntryTests],
  ['resolveCodePath', resolveCodePathTests],
  ['rowColumnToOffset', rowColumnToOffsetTests],
  ['offsetUnderPointer', offsetUnderPointerTests],
  ['spanCovers', spanCoversTests],
  ['typeReferenceAtName', typeReferenceAtNameTests],
  ['typeShapeTree', typeShapeTreeTests],
  ['writtenGenericInfo', writtenGenericInfoTests],
  ['declarationParams', declarationParamsTests],
  ['abstractEntry', abstractEntryTests],
  ['keyofAliasInfo', keyofAliasInfoTests],
  ['aliasWrittenReference', aliasWrittenReferenceTests],
  ['isPlainAlias', isPlainAliasTests],
  ['developedAliasTokens', developedAliasTokensTests],
  ['boxPath', boxPathTests],
  ['typedefTypeParameters', typedefTypeParametersTests],
  ['typedefWrittenType', typedefWrittenTypeTests],
  ['probeAliasText', probeAliasTextTests],
  ['probeTypeNode', probeTypeNodeTests],
  ['effectiveConstraintNode', effectiveConstraintNodeTests],
  ['isDevelopable', isDevelopableTests],
  ['scopeParamsIn', scopeParamsInTests],
  ['scopeAliasText', scopeAliasTextTests],
  ['boxScopeProbe', boxScopeProbeTests],
  ['memberSpellings', memberSpellingsTests],
  ['signatureTokens', signatureTokensTests],
  ['unionDisplayMembers', unionDisplayMembersTests],
  ['unionTokens', unionTokensTests],
  ['postfixTypeTokens', postfixTypeTokensTests],
  ['tupleTokens', tupleTokensTests],
  ['objectTokens', objectTokensTests],
  ['isFunctionShape', isFunctionShapeTests],
  ['postfixNeedsParens', postfixNeedsParensTests],
  ['rejectedAnnotation', rejectedAnnotationTests],
  ['diagnosticsWithin', diagnosticsWithinTests],
  ['annotatedReference', annotatedReferenceTests],
  ['foldRegions', foldRegionsTests],
  ['foldTokens', foldTokensTests],
  ['problemsAtOffset', problemsAtOffsetTests],
  ['hoverCard', hoverCardTests],
  ['attachCompletions', attachCompletionsTests],
  ['attachDiagnostics', attachDiagnosticsTests],
  ['attachTypeExplorer', attachTypeExplorerTests],
  ['fetchModuleGraph', fetchModuleGraphTests],
  ['withFileText', withFileTextTests],
  ['docCommentTrigger', docCommentTriggerTests],
  ['functionAfterOffset', functionAfterOffsetTests],
  ['usageTypeOfParameter', usageTypeOfParameterTests],
  ['docCommentTemplate', docCommentTemplateTests],
  ['attachDocComments', attachDocCommentsTests],
  ['appendCardToken', appendCardTokenTests],
  ['attachHoverCard', attachHoverCardTests],
  ['dragByGrip', dragByGripTests],
  ['renderHoverCard', renderHoverCardTests],
  ['syncedLanguageService', syncedLanguageServiceTests],
  ['editorDig', editorDigTests],
  ['editorHover', editorHoverTests],
];
let passed = 0;
let failed = 0;
for (const [name, tests] of suites) {
  for (const test of tests) {
    const label = name + ':' + test.name;
    try {
      const result = await test();
      if (result === true) {
        passed++;
      } else {
        failed++;
        console.error('FAIL ' + label + ' returned ' + result);
      }
    } catch (error) {
      failed++;
      console.error('FAIL ' + label + ' threw ' + error.message);
    }
  }
}
console.log(passed + ' passed, ' + failed + ' failed');
if (failed > 0) {
  process.exit(1);
}
