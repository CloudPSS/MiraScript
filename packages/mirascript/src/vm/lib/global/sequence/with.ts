import { VM_ARRAY_MAX_LENGTH } from '../../../../helpers/constants.js';
import { toNumber, toString } from '../../../../helpers/convert/index.js';
import { isVmArray, isVmRecord } from '../../../../helpers/types/index.js';
import { isArray, isInteger, isFinite, NotNumber, setRecord, getRecord } from '../../../../helpers/utils.js';
import { $El } from '../../../operations/helpers.js';
import type { VmArray, VmConst, VmValue } from '../../../types/index.js';
import { VmLib, expectArrayOrRecord, expectConst, throwError } from '../../helpers.js';

const arrIndex = (index: NonNullable<VmConst>): number => {
    const num = toNumber(index, NotNumber);
    if (!isFinite(num) || num < 0) {
        throwError('Array index must be a non-negative integer', index);
    }
    const idx = Math.trunc(num);
    if (idx >= VM_ARRAY_MAX_LENGTH) {
        throwError(`Array index exceeds maximum limit of ${VM_ARRAY_MAX_LENGTH}`, index);
    }
    return idx;
};

const isArrIndex = (key: NonNullable<VmConst>): key is number => {
    if (typeof key != 'number') return false;
    return isInteger(key) && key >= 0 && key < VM_ARRAY_MAX_LENGTH;
};

const withInner = (obj: VmConst | undefined, key: VmArray, keyIndex: number, value: VmConst): VmConst => {
    if (keyIndex >= key.length) {
        return value;
    }
    const k = key[keyIndex]!;
    let result: Array<VmConst | undefined> | Record<string, VmConst | undefined>;
    if (isVmArray(obj)) {
        result = [...obj];
    } else if (isVmRecord(obj)) {
        result = { ...obj };
    } else if (isArrIndex(k)) {
        result = [];
    } else {
        result = {};
    }
    if (isArray(result)) {
        const index = arrIndex(k);
        while (index >= result.length) {
            result.push(null);
        }
        result[index] = withInner(result[index], key, keyIndex + 1, value);
    } else {
        const prop = toString(k, undefined);
        setRecord(result, prop, withInner(result[prop], key, keyIndex + 1, value));
    }
    return result;
};

/** 保留写入顺序的键值对。 */
type Entry = [NonNullable<VmConst>, VmConst];

const normalizeEntries = (data: VmConst, entries: Array<VmValue | undefined>): Entry[] => {
    if (entries.length % 2 !== 0) {
        throwError('Expected even number of entries', data);
    }
    // 同一键的两次写入之间可能还有嵌套路径更新。
    const entryData: Entry[] = [];
    for (let i = 0; i < entries.length; i += 2) {
        let key = entries[i]!;
        expectConst('key', key, data);
        if (key == null) {
            continue;
        }
        if (isVmArray(key)) {
            if (key.length === 0 || key.includes(null) || key.includes(undefined)) {
                continue;
            }
            if (key.length === 1) {
                key = key[0]!;
            }
        }
        const value = entries[i + 1]!;
        entryData.push([key, $El(value)]);
    }
    return entryData;
};

const _with = VmLib(
    (data, ...entries) => {
        expectArrayOrRecord('data', data, data);
        if (entries.length === 0) {
            return data;
        }

        const entryData = normalizeEntries(data, entries);
        if (isVmArray(data)) {
            const result: Array<VmConst | undefined> = [...data];
            for (const [key, value] of entryData) {
                let index: number;
                let val: VmConst;
                if (isVmArray(key)) {
                    index = arrIndex(key[0]!);
                    val = withInner(result[index], key, 1, value);
                } else {
                    index = arrIndex(key);
                    val = value;
                }
                while (index > result.length) {
                    result.push(null);
                }
                result[index] = val;
            }
            return result;
        } else {
            const result: Record<string, VmConst | undefined> = { ...data };
            for (const [key, value] of entryData) {
                let prop: string;
                let val: VmConst;
                if (isVmArray(key)) {
                    const firstKey = key[0]!;
                    prop = toString(firstKey, undefined);
                    val = withInner(getRecord(result, prop), key, 1, value);
                } else {
                    prop = toString(key, undefined);
                    val = value;
                }
                setRecord(result, prop, val);
            }
            return result;
        }
    },
    {
        summary: '在数组或记录中设置多个键值对',
        params: {
            data: { type: 'array | record', description: '要设置的数组或记录' },
            '..entries': {
                type: '[..[number | string | (number | string)[], any][]]',
                description: '要设置的键值对，成对出现；键可以是一个值或一个数组（表示嵌套路径）',
            },
        },
        returns: { type: 'type(data)' },
        examples: [
            `with([10, 20], 2, 99, 3 ,100) // [10, 20, 99, 100]`,
            `(a: 1)::with(["b", 1], 2) // (a: 1, b: [nil, 2])`,
        ],
    },
);
export { _with as with };
