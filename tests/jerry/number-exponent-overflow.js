// Copyright JS Foundation and other contributors, http://js.foundation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// A zero significand stays zero however large the exponent is.
assert (Number ("0e400") === 0);
assert (Number ("0.0e999") === 0);
assert (Number ("-0e400") === 0);

// Trailing characters still make the result NaN.
assert (isNaN (Number ("1e400x")));
assert (isNaN (Number ("1e-400x")));

// Genuine overflow and underflow are unchanged.
assert (Number ("1e400") === Infinity);
assert (Number ("-1e400") === -Infinity);
assert (Number ("1e-400") === 0);
assert (Number ("1e999999999999999999") === Infinity);
assert (Number ("1e-999999999999999999") === 0);

// The significand's decimal shift counts towards the exponent.
assert (0.1e309 === 1e308);
assert (Number ("50e-325") === 5e-324);
assert (Number ("100e-325") === 1e-323);
